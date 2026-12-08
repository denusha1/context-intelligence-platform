from functools import lru_cache
from typing import Annotated, Any
from uuid import UUID

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import PyJWKClient, PyJWKClientConnectionError, PyJWKClientError
from jwt.exceptions import InvalidTokenError
from pydantic import BaseModel

from app.core.config import Settings, get_settings

BEARER_CHALLENGE = {"WWW-Authenticate": "Bearer"}
ASYMMETRIC_ALGORITHMS = {"ES256", "RS256"}
bearer_scheme = HTTPBearer(auto_error=False)


class AuthenticatedUser(BaseModel):
    id: UUID
    email: str | None = None
    role: str


class AuthenticationServiceUnavailable(Exception):
    """The configured Supabase signing-key service could not be reached."""


def _unauthorized() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Not authenticated",
        headers=BEARER_CHALLENGE,
    )


def _issuer(settings: Settings) -> str:
    if settings.supabase_jwt_issuer:
        return settings.supabase_jwt_issuer.rstrip("/")
    if settings.supabase_url:
        return f"{settings.supabase_url.rstrip('/')}/auth/v1"
    raise AuthenticationServiceUnavailable


def _jwks_url(settings: Settings) -> str:
    if settings.supabase_jwks_url:
        return settings.supabase_jwks_url
    if settings.supabase_url:
        return f"{settings.supabase_url.rstrip('/')}/auth/v1/.well-known/jwks.json"
    raise AuthenticationServiceUnavailable


@lru_cache(maxsize=8)
def _get_jwks_client(url: str) -> PyJWKClient:
    return PyJWKClient(url, cache_jwk_set=True, lifespan=300, timeout=5)


def verify_access_token(
    token: str,
    settings: Settings | None = None,
    jwks_client: Any | None = None,
) -> AuthenticatedUser:
    settings = settings or get_settings()
    try:
        issuer = _issuer(settings)
        header = jwt.get_unverified_header(token)
        algorithm = header.get("alg")

        if algorithm in ASYMMETRIC_ALGORITHMS:
            client = jwks_client or _get_jwks_client(_jwks_url(settings))
            key = client.get_signing_key_from_jwt(token).key
        elif algorithm == "HS256" and settings.supabase_jwt_secret:
            # Backward compatibility for projects that have not migrated off the
            # legacy Supabase JWT secret. Never use the frontend API key here.
            key = settings.supabase_jwt_secret
        else:
            raise _unauthorized()

        claims = jwt.decode(
            token,
            key=key,
            algorithms=[algorithm],
            audience=settings.supabase_jwt_audience,
            issuer=issuer,
            options={"require": ["exp", "iss", "aud", "sub", "role"]},
        )
        if claims.get("role") != "authenticated":
            raise _unauthorized()
        user_id = UUID(claims["sub"])
        email = claims.get("email")
        return AuthenticatedUser(
            id=user_id,
            email=email if isinstance(email, str) else None,
            role="authenticated",
        )
    except HTTPException:
        raise
    except PyJWKClientConnectionError as exc:
        raise AuthenticationServiceUnavailable from exc
    except (InvalidTokenError, PyJWKClientError, ValueError, TypeError) as exc:
        raise _unauthorized() from exc


def get_current_user(
    credentials: Annotated[
        HTTPAuthorizationCredentials | None,
        Depends(bearer_scheme),
    ] = None,
) -> AuthenticatedUser:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise _unauthorized()
    try:
        return verify_access_token(credentials.credentials)
    except AuthenticationServiceUnavailable as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication service is unavailable",
        ) from exc
