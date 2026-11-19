# Earth
A private photographic atlas of 256 places. The hosted Worker runs behind owner authentication. Photo credits are linked at the end of the gallery.

Run `python tools/build.py` with Pillow installed to prepare the static gallery and two WebP thumbnail sizes. The GitHub workflow builds a private artifact. To build the Worker entry point, run `python tools/build.py --linked` and then `python tools/worker.py dist/server/index.js`. Keep the authentication gateway in front of the Worker.
