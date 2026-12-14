from typing import Literal, Self

from pydantic import Field, model_validator

from cellscribe.modules.intake.rules.shared import Strict, WithheldAction

MediaType = Literal[
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "text/csv", "application/zip"
]
SizeChoice = Literal[5_000_000, 10_000_000, 25_000_000, 50_000_000]


class FileRule(Strict):
    media_type: MediaType
    label: str = Field(min_length=1)
    extension: str = Field(pattern=r"^\.[a-z0-9]+$")
    allowed: bool
    max_bytes: SizeChoice


class ArchiveLimits(Strict):
    max_depth: int = Field(ge=1)
    max_files: int = Field(ge=1)
    max_ratio: int = Field(ge=1)


class FileRules(Strict):
    rules: list[FileRule]
    archive_limits: ArchiveLimits
    version: int = Field(ge=1)
    allowed_actions: list[Literal["edit"]]
    withheld_actions: list[WithheldAction]


class FileRuleChange(Strict):
    media_type: MediaType
    allowed: bool
    max_bytes: SizeChoice


class FileRulesUpdate(Strict):
    rules: list[FileRuleChange] = Field(min_length=1, max_length=3)

    @model_validator(mode="after")
    def one_row_each(self) -> Self:
        if len({change.media_type for change in self.rules}) != len(self.rules):
            raise ValueError("each type appears once")
        return self


# The file rules' response and request models, as the contract's FileRules and FileRulesUpdate give them.
