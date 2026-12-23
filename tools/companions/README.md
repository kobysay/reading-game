# Companions

The four companions are 3D models written in Python for Blender. To make the pictures again (Python 3.13):

```
pip install bpy==5.3.1 scikit-image scipy pillow
cd tools/companions
python anim.py cat 5 frames 448 18     # one form: 16 poses and a closed-eyes picture
python pack.py frames ../../companions cat5
```

`kit.py` is the sculpting kit, `robot.py`, `dino.py`, `cat.py` and `fairy.py` are the models, and `anim.py` moves the arms, wings, tail and chest. After changing pictures, raise `ART` in `buddies.js`. All 20 forms take about an hour on 4 cores.
