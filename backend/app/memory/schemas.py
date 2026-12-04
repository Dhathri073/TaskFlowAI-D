from datetime import datetime, time
from enum import Enum
from uuid import UUID



from pydantic import BaseModel, ConfigDict, Field, model_validator


class APIModel(BaseModel):
    model_config = ConfigDict(populate_by_name=True, from_attributes=True)


class WorkingHours(APIModel):
    start: time
    end: time

    @model_validator(mode="after")
    def check_order(self):
        if self.end <= self.start:
            raise ValueError("workingHours end must be later than start")
        return self


class PreferencesUpdateRequest(APIModel):
    timezone: str = Field(min_length=1)
    working_hours: WorkingHours = Field(alias="workingHours")


class PreferencesResponse(APIModel):
    timezone: str
    working_hours: WorkingHours = Field(alias="workingHours")


class MessageRole(str, Enum):
    USER = "user"
    ASSISTANT = "assistant"


class ChatMessageCreateRequest(APIModel):
    conversation_id: UUID = Field(alias="conversationId")
    role: MessageRole
    content: str = Field(min_length=1)


class ChatMessageResponse(APIModel):
    id: UUID
    conversation_id: UUID = Field(alias="conversationId")
    role: MessageRole
    content: str
    created_at: datetime = Field(alias="createdAt")


class ChatHistoryQuery(APIModel):
    limit: int = Field(default=20, ge=1, le=100)
    cursor: str | None = None


class ChatHistoryResponse(APIModel):
    conversation_id: UUID = Field(alias="conversationId")
    messages: list[ChatMessageResponse]
    next_cursor: str | None = Field(default=None, alias="nextCursor")


class LongTermMemoryUpdateRequest(APIModel):
    summary: str = Field(min_length=1)


class LongTermMemoryResponse(APIModel):
    summary: str
    updated_at: datetime | None = Field(default=None, alias="updatedAt")