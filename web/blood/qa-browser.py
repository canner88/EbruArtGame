# Compatibility entry point for the current Blood R3 browser suite.
from pathlib import Path
from runpy import run_path
run_path(str(Path(__file__).with_name('qa-browser-r3.py')),run_name='__main__')
