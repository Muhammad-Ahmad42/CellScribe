from cellscribe.core.problems import ProblemType

ALREADY_DECIDED = ProblemType("/problems/approval-already-decided", "Already decided", 409)
FIGURE_HELD = ProblemType("/problems/figure-held", "A figure is held back", 403)
AUTHOR_CANNOT_APPROVE = ProblemType("/problems/author-cannot-approve", "The author cannot approve", 403)
ASSIGNED_ELSEWHERE = ProblemType("/problems/assigned-elsewhere", "Assigned to someone else", 403)
SUPERSEDED = ProblemType("/problems/approval-superseded", "Replaced by a newer analysis", 403)
ISSUE_SUPERSEDED = ProblemType("/problems/issue-superseded", "A newer analysis replaced this issue", 409)
CHECK_RUNNING = ProblemType("/problems/check-running", "A check is already running", 409)
EXPORT_TOO_LARGE = ProblemType("/problems/export-too-large", "Too many events to export", 422)

WITHHELD = {
    "figure_held": FIGURE_HELD,
    "author_cannot_approve": AUTHOR_CANNOT_APPROVE,
    "assigned_elsewhere": ASSIGNED_ELSEWHERE,
    "superseded": SUPERSEDED,
}


# The problem types of workflow: a decided approval, the four withheld actions, labels, checks and exports.
