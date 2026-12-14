import re
import unicodedata

from cellscribe.modules.ai.checker.digits import normalise
from cellscribe.modules.ai.checker.numbers import mask
from cellscribe.modules.ai.types import Packet

_WORDS = (
    "zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|"
    "sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|"
    "hundred|thousand|million|billion|percent|per\\s+cent"
)
_NUMBER_WORD = re.compile(rf"\b(?:{_WORDS})\b", re.IGNORECASE)


def has_loose_number(text: str, packet: Packet) -> bool:
    flat = mask(normalise(text), packet)
    if _NUMBER_WORD.search(flat):
        return True
    return any(unicodedata.numeric(ch, None) is not None for ch in flat)


# Finds a figure written as a digit, a numeral of any script or a number word outside the allowed identifiers.
