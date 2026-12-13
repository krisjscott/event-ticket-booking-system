from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

MAX_BCRYPT_PASSWORD_BYTES = 72


class RegisterRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)

    @field_validator("name")
    @classmethod
    def strip_and_check_name(cls, raw_name: str) -> str:
        clean_name = raw_name.strip()
        if not clean_name:
            raise ValueError("Name cannot be blank.")
        return clean_name

    @field_validator("password")
    @classmethod
    def check_password_byte_length(cls, raw_password: str) -> str:
        if len(raw_password.encode("utf-8")) > MAX_BCRYPT_PASSWORD_BYTES:
            raise ValueError("Password cannot exceed 72 UTF-8 bytes.")
        return raw_password


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    role: str

    model_config = ConfigDict(from_attributes=True)


class AuthResponse(BaseModel):
    token: str
    user: UserResponse
