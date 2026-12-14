from cellscribe.modules.analysis.schemas import RunScope


def covers(scope: RunScope, cell_id: int, slot: int) -> bool:
    if cell_id in scope.excluded_cell_ids:
        return False
    if scope.kpi_slots is not None and slot not in scope.kpi_slots:
        return False
    return scope.cell_ids is None or cell_id in scope.cell_ids


# Whether a run's scope covered a cell and a KPI, from the cell IDs the run kept.
