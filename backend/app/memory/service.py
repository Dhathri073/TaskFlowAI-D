"""Memory, chat history, and preference service."""

from uuid import UUID

from app.memory.schemas import (
    ChatHistoryQuery,
    ChatHistoryResponse,
    ChatMessageCreateRequest,
    ChatMessageResponse,
    LongTermMemoryResponse,
    LongTermMemoryUpdateRequest,
    PreferencesResponse,
    PreferencesUpdateRequest,
)


def get_preferences() -> PreferencesResponse:
    """Return the saved user preferences."""
    raise NotImplementedError("Preference reads are not implemented.")


def update_preferences(
    request: PreferencesUpdateRequest,
) -> PreferencesResponse:
    """Validate and save the user's preferences."""
    raise NotImplementedError("Preference updates are not implemented.")


def save_chat_message(
    request: ChatMessageCreateRequest,
) -> ChatMessageResponse:
    """Save one user or assistant message."""
    raise NotImplementedError("Saving chat messages is not implemented.")


def get_chat_history(
    conversation_id: UUID,
    query: ChatHistoryQuery,
) -> ChatHistoryResponse:
    """Return recent messages for a conversation."""
    raise NotImplementedError("Chat history reads are not implemented.")


def get_long_term_memory() -> LongTermMemoryResponse:
    """Return the saved long-term memory summary."""
    raise NotImplementedError("Long-term memory reads are not implemented.")


def update_long_term_memory(
    request: LongTermMemoryUpdateRequest,
) -> LongTermMemoryResponse:
    """Save an updated long-term memory summary."""
    raise NotImplementedError("Long-term memory updates are not implemented.")