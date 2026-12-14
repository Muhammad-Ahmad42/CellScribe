import unicodedata

_NBSP = chr(0xA0)
_MARKS = {
    chr(0x66B): ".",
    chr(0x66C): ",",
    chr(0x66A): "%",
    chr(0x2212): "-",
    chr(0x202F): _NBSP,
    chr(0x2009): _NBSP,
}


def normalise(text: str) -> str:
    out = []
    for ch in text:
        if ch in _MARKS:
            out.append(_MARKS[ch])
        elif ch.isdecimal():
            out.append(str(unicodedata.decimal(ch)))
        elif ch.isdigit():
            out.append(str(unicodedata.digit(ch)))
        else:
            out.append(ch)
    return "".join(out)


# Maps every decimal digit and number separator to its Western form, one character for one.
