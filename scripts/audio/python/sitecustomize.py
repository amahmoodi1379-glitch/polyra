"""Piper's onnxruntime on one thread (DECISIONS.md 6 Dec 2026).

scripts/audio/piper.ts puts this folder first on PYTHONPATH, so Python loads this file before Piper starts. Left to
itself, onnxruntime makes one worker thread per core of the whole machine and ties each to its own core, whatever
processor the generator was started on: on the server Piper then used up the service's share of the processor on many
processors at once, and pages waited. With one thread it stays on the processor it was given, where the app comes first.
"""

try:
    import onnxruntime as _ort
except ImportError:  # Not Piper's Python: nothing to do.
    _ort = None

if _ort is not None:
    _start = _ort.InferenceSession.__init__

    def _one_thread(self, path_or_bytes, sess_options=None, *args, **kwargs):
        options = sess_options if sess_options is not None else _ort.SessionOptions()
        options.intra_op_num_threads = 1
        options.inter_op_num_threads = 1
        _start(self, path_or_bytes, options, *args, **kwargs)

    _ort.InferenceSession.__init__ = _one_thread
