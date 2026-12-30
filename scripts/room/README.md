# The room

The pictures in `public/room` are rendered with [Blender](https://www.blender.org) 5.3 from `room.py`. The furniture, plants, books, suitcase, lantern and surfaces are from [Poly Haven](https://polyhaven.com) (CC0). The rest is modelled in the script.

From an empty folder (the downloads are about 700 MB):

```sh
python3 <here>/fetch.py
blender -b --factory-startup -P <here>/room.py -- w=300 s=4 out=x.png                                # writes spots.json
blender -b --factory-startup -P <here>/room.py -- w=1800 s=220 mode=night on=Lanterna out=lanterna-night.png
```

`on` is the app that is picked, `mode` is `day` or `night`. It renders on a Mac's GPU (Metal).

`spots.json` has each thing's left, top, right and bottom in percent. `Room.tsx` wants left, top, width and height.

A new app needs its object in `room.py`, two pictures, and a line in `things` in `Room.tsx`. If the object shows when it isn't picked, render the other apps again too.
