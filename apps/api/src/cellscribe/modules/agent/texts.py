from cellscribe.core.problems import ProblemType

AGENT_RUN_NOT_RERUNNABLE = ProblemType("/problems/agent-run-not-rerunnable", "This run can't run again", 409)
ALREADY_SENT_FOR_APPROVAL = ProblemType(
    "/problems/already-sent-for-approval", "Already sent for approval", 409
)
FIGURE_HELD_DETAIL = "A figure in the draft is held back, so it can't go for approval yet."
EXPORT_TOO_LARGE = ProblemType("/problems/export-too-large", "Too large to export at once", 422)
NOT_RERUNNABLE_DETAIL = "This run is still under way or already sent its reply."
RULE_LABELS = {
    "send": "Replies on its own to the approved internal list",
    "approve": "Drafts a reply; a named approver decides",
    "hand_over": "Hands the email over to a person",
    "quarantine": "Holds the email in quarantine",
}
CANNOT_EDIT = "Only an admin or an owner can change the agent's settings."


# Display text and the problem type of the agent's routes.
