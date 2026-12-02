"""Approval request and decision service placeholders."""


def create_approval(request):
    """TODO: Store an immutable proposal as pending approval."""
    raise NotImplementedError("Approval creation is not implemented.")


def get_approval(approval_id):
    """TODO: Return an approval request and its lifecycle state."""
    raise NotImplementedError("Approval lookup is not implemented.")


def decide_approval(approval_id, request):
    """TODO: Record one explicit decision for a pending request."""
    raise NotImplementedError("Approval decisions are not implemented.")
