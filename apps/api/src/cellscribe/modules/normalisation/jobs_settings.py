from cellscribe.core.jobs.registry import JobKind
from cellscribe.modules.normalisation.source_test import SOURCE_TEST
from cellscribe.modules.normalisation.source_test_job import STEPS as TEST_STEPS
from cellscribe.modules.normalisation.source_test_job import source_test, subjects_of_tests
from cellscribe.modules.normalisation.topology import TOPOLOGY_IMPORT
from cellscribe.modules.normalisation.topology_job import STEPS as IMPORT_STEPS
from cellscribe.modules.normalisation.topology_job import subjects_of_imports, topology_import

KINDS: tuple[JobKind, ...] = (
    JobKind(
        SOURCE_TEST,
        "workspace",
        source_test,
        "Test a source",
        timeout_seconds=900,
        steps=TEST_STEPS,
        subjects=subjects_of_tests,
    ),
    JobKind(
        TOPOLOGY_IMPORT,
        "workspace",
        topology_import,
        "Import a site list",
        timeout_seconds=1800,
        steps=IMPORT_STEPS,
        subjects=subjects_of_imports,
    ),
)


# The source test and the site-list import jobs, registered in job_kinds.py.
