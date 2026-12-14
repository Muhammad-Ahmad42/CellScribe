from cellscribe.modules.normalisation.packs.model import Pack, PackColumn, PackKpi


def _rate(name: str, kpi: str) -> tuple[PackColumn, ...]:
    return (
        PackColumn(f"{name} Success Rate (%)", "kpi_value", kpi),
        PackColumn(f"{name} Successes", "kpi_numerator", kpi),
        PackColumn(f"{name} Attempts", "kpi_denominator", kpi),
    )


KPIS = (
    PackKpi("cell_availability", "Cell availability", "%", "higher", "availability"),
    PackKpi("rrc_setup_sr", "RRC setup success", "%", "higher", "ratio"),
    PackKpi("call_drop_rate", "Call drop rate", "%", "lower", "ratio"),
    PackKpi("pscell_change_sr", "PSCell change success", "%", "higher", "ratio"),
    PackKpi("sgnb_addition_sr", "SgNB addition success", "%", "higher", "ratio"),
    PackKpi("dl_throughput", "DL throughput", "Mbps", "higher", "mean"),
)
COLUMNS = (
    PackColumn("Date", "date"),
    PackColumn("Cell Name", "cell"),
    *_rate("PSCell Change", "pscell_change_sr"),
    *_rate("SgNB Addition", "sgnb_addition_sr"),
    *_rate("RRC Setup", "rrc_setup_sr"),
    PackColumn("DL User Throughput (Mbps)", "kpi_value", "dl_throughput"),
    PackColumn("Cell Availability (%)", "kpi_value", "cell_availability"),
    PackColumn("Call Drop Rate (%)", "kpi_value", "call_drop_rate"),
    PackColumn("Call Drops", "kpi_numerator", "call_drop_rate"),
    PackColumn("Call Attempts", "kpi_denominator", "call_drop_rate"),
)
HUAWEI_NR_DAILY = Pack(
    code="huawei_nr_daily",
    label="Huawei NR daily",
    rat="NR",
    date_formats=("%d/%m/%Y", "%d-%b-%Y"),
    columns=COLUMNS,
    kpis=KPIS,
)


# Huawei NR daily pack, provisional: web fixture names until the sample workbook (B14) arrives.
