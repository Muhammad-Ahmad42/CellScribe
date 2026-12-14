from cellscribe.core.problems import ProblemType

LIST_NAME_TAKEN = ProblemType("/problems/list-name-taken", "Name already used", 409)
LIST_CHANGE_WAITING = ProblemType("/problems/list-change-waiting", "A change is already waiting", 409)
ALERT_RULE_EXISTS = ProblemType("/problems/alert-rule-exists", "Rule already exists", 409)


# The problem types of recipient lists and alert rules.
