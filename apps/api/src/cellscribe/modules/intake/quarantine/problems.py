from cellscribe.core.problems import ProblemType

QUARANTINE_INFECTED = ProblemType("/problems/quarantine-infected", "Can't release an infected email", 409)
QUARANTINE_NOT_SCANNED = ProblemType("/problems/quarantine-not-scanned", "Not scanned", 409)
QUARANTINE_HANDLED = ProblemType("/problems/quarantine-already-handled", "Already handled", 409)
SENDER_NOT_AUTHENTICATED = ProblemType("/problems/sender-not-authenticated", "Can't allow this sender", 409)


# The problem types of the held emails.
