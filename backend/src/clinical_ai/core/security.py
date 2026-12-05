import hashlib
import secrets

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError

from clinical_ai.core.errors import AuthenticationError, ValidationError

password_hasher = PasswordHasher()


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(password_hash: str, password: str) -> None:
    try:
        password_hasher.verify(password_hash, password)
    except (InvalidHashError, VerificationError, VerifyMismatchError) as error:
        raise AuthenticationError("Invalid email or password") from error


def generate_session_token() -> str:
    return secrets.token_urlsafe(48)


def hash_session_token(token: str) -> str:
    return hashlib.sha256(token.encode("ascii")).hexdigest()


def validate_password(password: str) -> None:
    if len(password) < 8:
        raise ValidationError("Password must contain at least 8 characters")

