from cellscribe.core.problems import ProblemType

ALREADY_WAITING = ProblemType("/problems/already-sent-for-approval", "Already sent for approval", 409)
NOT_READY = ProblemType("/problems/pack-not-ready", "The pack can't be sent for approval now", 409)


# The problem types of compliance packs.
