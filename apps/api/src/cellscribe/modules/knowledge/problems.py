from cellscribe.core.problems import ProblemType

FILE_TOO_LARGE = ProblemType("/problems/file-too-large", "Too large", 413)
UNSUPPORTED_TYPE = ProblemType("/problems/unsupported-file-type", "Wrong type", 415)
AI_BUDGET_USED = ProblemType("/problems/ai-budget-used", "Questions are paused", 503)
TOO_LARGE_DETAIL = "This file is too large."
WRONG_TYPE_DETAIL = "This file type isn't supported."
BUDGET_DETAIL = "This workspace's AI budget for today is used up."


# The problem types of D11 and D12 that the contract names and core does not hold.
