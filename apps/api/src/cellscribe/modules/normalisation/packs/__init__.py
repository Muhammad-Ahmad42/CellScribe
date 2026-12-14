from collections.abc import Iterable

from cellscribe.modules.normalisation.packs.huawei_nr_daily import HUAWEI_NR_DAILY
from cellscribe.modules.normalisation.packs.model import Pack, PackColumn, PackKpi, header_key

PACKS: tuple[Pack, ...] = (HUAWEI_NR_DAILY,)


def match_pack(headers: Iterable[str]) -> Pack | None:
    seen = tuple(headers)
    best = max(PACKS, key=lambda pack: len(pack.present(seen)))
    return best if best.matches(seen) else None


def pack_by_code(code: str | None) -> Pack | None:
    return next((pack for pack in PACKS if pack.code == code), None)


__all__ = ["PACKS", "Pack", "PackColumn", "PackKpi", "header_key", "match_pack", "pack_by_code"]

# Vendor packs and the lookup that matches a file's headers to one.
