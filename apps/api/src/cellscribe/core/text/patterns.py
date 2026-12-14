import re

EMAIL_MARK = "[email address]"
IMSI_MARK = "[IMSI]"
PHONE_MARK = "[phone number]"
EMAIL = re.compile(r"[A-Za-z0-9._%+'-]{1,64}@[A-Za-z0-9-]{1,63}(?:\.[A-Za-z0-9-]{1,63}){1,8}")
IMSI = re.compile(r"(?<![\d])\d{15}(?![\d])")
PHONE = re.compile(
    r"(?<![\w+])(?:\+|00)\d(?:[\s().-]?\d){7,14}(?!\d)"
    r"|(?<![\w+])0\d(?:[\s().-]?\d){8,11}(?!\d)"
    r"|(?<![\w+])\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}(?!\d)"
)


# The email, IMSI and phone patterns and their marks, shared by every masking rule.
