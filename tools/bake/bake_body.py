import time, numpy as np, os, sys
from core import *
from preview import *
import cv2
t0=time.time()
OUT=os.environ.get("VOID_BAKE_OUT","/tmp/bake"); os.makedirs(OUT,exist_ok=True)
def tick(m): print(f"[{time.time()-t0:5.1f}s] {m}",flush=True)

# ---------- primitive groups ----------
torso = torso_sdf(X,Y,Z)
head  = smin(head_sdf(X,Y,Z), seg_sdf(X,Y,Z,(0,2.70,0),(0,3.02,0),0.062,0.048), 0.03)
arms=None; hands=None
for sgn in (1,-1):
    S,E,W,d=arm_pts(sgn)
    a = smin(sphere_sdf(X,Y,Z,S,0.064), seg_sdf(X,Y,Z,S,E,LIM["upperArm"]["top"],LIM["upperArm"]["bot"],0.01,0.35), 0.03)
    a = smin(a, sphere_sdf(X,Y,Z,E,0.044), 0.02)
    a = smin(a, seg_sdf(X,Y,Z,E,W,LIM["foreArm"]["top"],LIM["foreArm"]["bot"],0.012,0.3), 0.02)
    # hand: flat palm (thin in x, wide in z), finger paddle, thumb to the front
    palm = seg_sdf(X,Y,Z,W,W+0.10*d,0.03,0.027,sz=1.45,sx=0.6)
    fing = seg_sdf(X,Y,Z,W+0.09*d,W+0.2*d,0.026,0.012,sz=1.35,sx=0.5)
    thumb= seg_sdf(X,Y,Z,W+0.03*d+np.array([0,0,0.03]),W+0.1*d+np.array([0.0,0,0.062]),0.014,0.01)
    h = smin(smin(palm,fing,0.02),thumb,0.015)
    a = smin(a,h,0.02)
    arms = a if arms is None else np.minimum(arms,a)
tick("torso/head/arms")
legs=None
for sgn in (1,-1):
    Hh=np.array([sgn*LEG_X,HIP_Y,0.0]); K=np.array([sgn*LEG_X,KNEE_Y,0.0]); A=np.array([sgn*LEG_X,ANKLE_Y,0.0])
    l = smin(sphere_sdf(X,Y,Z,Hh,LIM["thigh"]["top"]), seg_sdf(X,Y,Z,Hh,K,LIM["thigh"]["top"],LIM["thigh"]["bot"],0.018,0.35), 0.03)
    l = smin(l, sphere_sdf(X,Y,Z,K,LIM["thigh"]["bot"]), 0.02)
    l = smin(l, seg_sdf(X,Y,Z,K,A,LIM["shin"]["top"],LIM["shin"]["bot"],0.014,0.35), 0.02)
    # arched pointed foot along FOOT_DIR
    a=FOOT_DIR; up=np.array([0,math.cos(0.25),math.sin(0.25)])
    rel=(X-A[0],Y-A[1],Z-A[2])
    s=rel[1]*a[1]+rel[2]*a[2]
    u2=rel[1]*up[1]+rel[2]*up[2]
    r=np.interp(-s,FOOT_P[:,1],FOOT_P[:,0],left=0.0,right=0.0).astype(np.float32)
    rho=np.sqrt((rel[0]/np.maximum(r,1e-3))**2+(u2/(np.maximum(r,1e-3)*0.8))**2)
    foot=np.where((s>-0.045)&(s<0.43),(rho-1)*r*0.9,0.3).astype(np.float32)
    l = smin(l,foot,0.02)
    legs = l if legs is None else np.minimum(legs,l)
tick("legs/feet")
body_f = smin(smin(smin(torso,head,0.03),arms,0.03),legs,0.03)
tick("union")
SD_body  = sdf_from_inside(body_f)
tick("sd body")
np.save(f"{OUT}/sd_body.npy",SD_body)
for name,f in (("torso",torso),("arms",arms),("legs",legs),("head",head)):
    np.save(f"{OUT}/sd_{name}.npy", sdf_from_inside(f)); tick("sd "+name)

# ---------- body mesh + skin ----------
m = extract(SD_body, cell=0.018); m = taubin(m, 10); m = orient(m, SD_body)
n = vertex_normals(m, SD_body)
W = bone_weights(m.v.astype(np.float64), sigma=0.03)
si,sw = top4(W)
print("body verts",len(m.v),"tris",len(m.f))
np.savez(f"{OUT}/body_mesh.npz", v=m.v, f=m.f, n=n, W=W)
write_asset(f"{OUT}/body", [Part("body",m,n,np.zeros((len(m.v),2),np.float32),si,sw)])

# ---------- previews ----------
S0=skin_matrices({})
walk={"root_t":(0,-0.03,0),"hipL":(-0.45,0,0),"kneeL":(0.0,0,0),"hipR":(0.45,0,0),"kneeR":(0.9,0,0),"armL":(0.3,0,0),"armR":(-0.3,0,0),"foreL":(-0.4,0,0),"foreR":(-0.25,0,0),"spine":(0,0.12,0.04)}
imgs=[]
for pose,yaw in ((S0,0.0),(S0,math.pi/2),(S0,0.6),(skin_matrices(walk),0.5)):
    v,nn = pose_part(m.v,n,si,sw,pose)
    imgs.append(render([(v,m.f,nn,(215,210,215))],yaw=yaw,size=(420,860)))
cv2.imwrite(f"{OUT}/body_preview.png",np.hstack(imgs)); tick("done")
