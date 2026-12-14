from cellscribe.core.problems import ProblemType

SIGNATURE_INVALID = ProblemType("/problems/signature-invalid", "Signature not accepted", 401)
MESSAGE_TOO_LARGE = ProblemType("/problems/message-too-large", "Message too large", 413)


# The hook's own problem types, as the contract names them.
