from datetime import UTC, datetime, timedelta
from types import SimpleNamespace
from uuid import uuid4

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.testclient import TestClient

from app.core import auth
from app.core.auth import AuthenticationServiceUnavailable, verify_access_token
from app.core.config import Settings
from app.main import app

ISSUER = "https://cip-test.supabase.co/auth/v1"


class FakeJwksClient:
    def __init__(self, key: object):
        self.key = key

    def get_signing_key_from_jwt(self, token: str) -> SimpleNamespace:
        return SimpleNamespace(key=self.key)


@pytest.fixture
def key_pair():
    private_key = ec.generate_private_key(ec.SECP256R1())
    return private_key, private_key.public_key()


@pytest.fixture
def settings() -> Settings:
    return Settings(supabase_url="https://cip-test.supabase.co")


def sign_token(private_key: object, **overrides: object) -> str:
    now = datetime.now(UTC)
    claims = {
        "sub": str(uuid4()),
        "email": "member@example.test",
        "role": "authenticated",
        "iss": ISSUER,
        "aud": "authenticated",
        "iat": now,
        "exp": now + timedelta(minutes=5),
    }
    claims.update(overrides)
    return jwt.encode(claims, private_key, algorithm="ES256", headers={"kid": "test-key"})


def test_valid_jwks_token_returns_authenticated_user(
    key_pair: tuple[object, object], settings: Settings
) -> None:
    private_key, public_key = key_pair
    user = verify_access_token(sign_token(private_key), settings, FakeJwksClient(public_key))
    assert user.email == "member@example.test"
    assert user.role == "authenticated"


def test_expired_token_is_rejected(key_pair: tuple[object, object], settings: Settings) -> None:
    private_key, public_key = key_pair
    token = sign_token(
        private_key,
        exp=datetime.now(UTC) - timedelta(minutes=1),
    )
    with pytest.raises(auth.HTTPException) as error:
        verify_access_token(token, settings, FakeJwksClient(public_key))
    assert error.value.status_code == 401


def test_invalid_signature_is_rejected(key_pair: tuple[object, object], settings: Settings) -> None:
    private_key, trusted_public_key = key_pair
    other_private_key = ec.generate_private_key(ec.SECP256R1())
    token = sign_token(other_private_key)
    with pytest.raises(auth.HTTPException) as error:
        verify_access_token(token, settings, FakeJwksClient(trusted_public_key))
    assert error.value.status_code == 401


@pytest.mark.parametrize(
    "claim,value",
    [("iss", "https://attacker.example/auth/v1"), ("aud", "service_role")],
)
def test_wrong_issuer_or_audience_is_rejected(
    claim: str,
    value: str,
    key_pair: tuple[object, object],
    settings: Settings,
) -> None:
    private_key, public_key = key_pair
    token = sign_token(private_key, **{claim: value})
    with pytest.raises(auth.HTTPException) as error:
        verify_access_token(token, settings, FakeJwksClient(public_key))
    assert error.value.status_code == 401


def test_service_role_token_is_not_an_authenticated_user(
    key_pair: tuple[object, object], settings: Settings
) -> None:
    private_key, public_key = key_pair
    token = sign_token(private_key, role="service_role")
    with pytest.raises(auth.HTTPException) as error:
        verify_access_token(token, settings, FakeJwksClient(public_key))
    assert error.value.status_code == 401


def test_missing_authentication_is_unauthorized() -> None:
    with TestClient(app) as client:
        response = client.get("/api/v1/auth/me")
    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Bearer"
    assert response.json() == {"detail": "Not authenticated"}


def test_protected_api_accepts_verified_bearer_token(
    monkeypatch: pytest.MonkeyPatch,
    key_pair: tuple[object, object],
    settings: Settings,
) -> None:
    private_key, public_key = key_pair
    token = sign_token(private_key)
    monkeypatch.setattr(auth, "get_settings", lambda: settings)
    monkeypatch.setattr(
        auth,
        "_get_jwks_client",
        lambda url: FakeJwksClient(public_key),
    )
    with TestClient(app) as client:
        response = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    assert response.json()["email"] == "member@example.test"
    assert response.json()["role"] == "authenticated"


def test_auth_fails_closed_when_supabase_is_not_configured() -> None:
    token = "eyJhbGciOiJFUzI1NiJ9.eyJzdWIiOiJ1c2VyIn0.invalid"
    with pytest.raises(AuthenticationServiceUnavailable):
        verify_access_token(token, Settings())
