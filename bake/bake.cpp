#include <embree4/rtcore.h>
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <thread>
#include <atomic>
#include <cstring>
#include <algorithm>
using namespace std; typedef unsigned u32;
struct V{float x,y,z;}; static V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};} static V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};} static V operator*(V a,float s){return{a.x*s,a.y*s,a.z*s};} static V operator*(V a,V b){return{a.x*b.x,a.y*b.y,a.z*b.z};}
static float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};} static V norm(V a){float l=sqrtf(dot(a,a));return l>1e-20f?a*(1/l):V{0,1,0};}
struct Rng{u32 s;float f(){s^=s<<13;s^=s>>17;s^=s<<5;return (s>>8)*(1.f/16777216.f);}};
u32 S,nv,nt,nc,nl; vector<V> P,N,A; vector<float> UV,L; vector<u32> I,F,C; vector<int> CT;
struct Tx{V p,n,ng;float w;u32 t;unsigned char ok,dot;}; vector<Tx> T; vector<V> D,E,E2,AL;
RTCScene sc; bool day; V SUN,SUNE;
V sky(V d){ if(day){ float t=max(d.y,0.f); V h{1.25f,1.3f,1.32f},z{0.62f,0.8f,1.08f}; float k=powf(1-t,3.f); V c=h*k+z*(1-k); if(d.y<0)c=V{.35f,.36f,.3f}; float s=max(0.f,dot(d,SUN)); c=c+V{1.6f,1.3f,.9f}*powf(s,24.f); return c;} float t=max(d.y,0.f); V h{.13f,.125f,.155f},z{.035f,.05f,.095f}; float k=powf(1-t,4.f); V c=h*k+z*(1-k); if(d.y<0)c=V{.02f,.022f,.03f}; return c; }
bool vis(V o,V d,float mx){ RTCRay r; r.org_x=o.x;r.org_y=o.y;r.org_z=o.z;r.tnear=0;r.dir_x=d.x;r.dir_y=d.y;r.dir_z=d.z;r.tfar=mx;r.mask=-1;r.flags=0;r.time=0; rtcOccluded1(sc,&r); return r.tfar>=0; }
template<class Fn> void par(u32 n,Fn f){ atomic<u32> c{0}; vector<thread> v; int k=thread::hardware_concurrency(); for(int i=0;i<k;i++)v.emplace_back([&]{ for(;;){u32 a=c.fetch_add(2048); if(a>=n)break; for(u32 j=a;j<min(n,a+2048);j++)f(j);} }); for(auto&t:v)t.join(); }
V onb(V n,float a,float b,float c){ V t=norm(cross(fabsf(n.y)<.9f?V{0,1,0}:V{1,0,0},n)),s=cross(n,t); return norm(t*a+s*b+n*c); }
V direct(const Tx&x,Rng&r){ V o=x.p+x.ng*.003f; V sum{0,0,0};
  if(day){ int k=16; for(int i=0;i<k;i++){ float a=r.f()*6.2832f,b=sqrtf(r.f())*.012f; V d=onb(SUN,cosf(a)*b,sinf(a)*b,1); float c=x.dot?.35f:dot(x.n,d); if(c<=0||(!x.dot&&dot(x.ng,d)<=0))continue; if(vis(o,d,1e9))sum=sum+SUNE*(c/k); } return sum; }
  for(u32 l=0;l<nl;l++){ float*q=&L[l*12]; V p{q[0],q[1],q[2]},dd{q[3],q[4],q[5]},c{q[6],q[7],q[8]}; V dv=p-x.p; float d2=dot(dv,dv); if(d2>100)continue; int k=d2<9?12:6; for(int i=0;i<k;i++){ V j=norm(V{r.f()*2-1,r.f()*2-1,r.f()*2-1})*q[9]; V v=p+j-o; float m2=dot(v,v),m=sqrtf(m2); V d=v*(1/m); float cs=x.dot?.3f:dot(x.n,d); if(cs<=0||(!x.dot&&dot(x.ng,d)<=0))continue; float cl=-dot(d,dd),g; if(q[11]>0){ g=q[11]+(1-q[11])*powf(fabsf(cl),3.f); } else { if(cl<=0)continue; g=powf(cl,q[10]); } if(vis(o,d,m-.06f))sum=sum+c*(g*cs/(m2+.02f)/k); } }
  return sum; }
V look(u32 t,float u,float v){ u32*i=&I[t*3]; float w=1-u-v; float a=UV[i[0]*2]*w+UV[i[1]*2]*u+UV[i[2]*2]*v,b=UV[i[0]*2+1]*w+UV[i[1]*2+1]*u+UV[i[2]*2+1]*v; u32 k=min(S-1,(u32)b)*S+min(S-1,(u32)a); return (D[k]+E[k])*A[i[0]]*(1/3.14159265f); }
V gather(const Tx&x,Rng&r,int n,float&bad){ V o=x.p+x.ng*.003f,sum{0,0,0}; int bk=0,nr=0; int q=(int)sqrtf((float)n); n=q*q; for(int i=0;i<n;i++){ float u1=((i%q)+r.f())/q,u2=((i/q)+r.f())/q; V d; if(x.dot){ float z=1-2*u1,s=sqrtf(max(0.f,1-z*z)); d=V{s*cosf(6.2832f*u2),z,s*sinf(6.2832f*u2)}; } else { float s=sqrtf(u1); d=onb(x.n,s*cosf(6.2832f*u2),s*sinf(6.2832f*u2),sqrtf(max(0.f,1-u1))); if(dot(d,x.ng)<=0.001f){d=d-x.ng*(2*dot(d,x.ng));} }
  RTCRayHit h; h.ray.org_x=o.x;h.ray.org_y=o.y;h.ray.org_z=o.z;h.ray.tnear=0;h.ray.dir_x=d.x;h.ray.dir_y=d.y;h.ray.dir_z=d.z;h.ray.tfar=1e9;h.ray.mask=-1;h.ray.flags=0;h.ray.time=0;h.hit.geomID=RTC_INVALID_GEOMETRY_ID;h.hit.instID[0]=RTC_INVALID_GEOMETRY_ID; rtcIntersect1(sc,&h);
  if(h.hit.geomID==RTC_INVALID_GEOMETRY_ID){sum=sum+sky(d);continue;} extern vector<u32> map; u32 t=map[h.hit.primID]; V ng{h.hit.Ng_x,h.hit.Ng_y,h.hit.Ng_z}; if(dot(ng,d)>0&&!(F[t]&2)){bk++;continue;} if(h.ray.tfar<.022f)nr++; sum=sum+look(t,h.hit.u,h.hit.v); }
  bad=max(bk/(float)n,(!x.dot&&nr>.86f*n)?.5f+.5f*nr/n:0.f); int g=max(1,n-bk); return sum*(3.14159265f/g); }
vector<u32> map;
void dilate(vector<V>&B,vector<unsigned char> ok){ // fill bad texels inside each chart, then a one-texel border
  for(u32 c=0;c<nc;c++){ int*q=&CT[c*5]; int x0=q[0],y0=q[1],w=q[2],h=q[3]; for(int it=0;it<400;it++){ vector<pair<int,V>> nw; bool any=false,hole=false; for(int y=-1;y<=h;y++)for(int x=-1;x<=w;x++){ int X=x0+x,Y=y0+y; if(X<0||Y<0||X>=(int)S||Y>=(int)S)continue; int k=Y*S+X; if(ok[k])continue; V s{0,0,0};float n=0; for(int b=-1;b<=1;b++)for(int a=-1;a<=1;a++){int XX=X+a,YY=Y+b; if(XX<x0-1||YY<y0-1||XX>x0+w||YY>y0+h||XX<0||YY<0||XX>=(int)S||YY>=(int)S)continue; int m=YY*S+XX; if(ok[m]){float ww=(a&&b)?.7f:1; s=s+B[m]*ww;n+=ww;}} if(n>0){nw.push_back({k,s*(1/n)});any=true;} else hole=true; } for(auto&e:nw){B[e.first]=e.second;ok[e.first]=1;} if(!any||!hole)break; } } }
int main(int c,char**v){ day=!strcmp(v[1],"day"); int iters=atoi(v[2]),n0=atoi(v[3]),n1=atoi(v[4]); FILE*f=fopen("bake/scene.bin","rb"); u32 hd[5]; fread(hd,4,5,f); S=hd[0];nv=hd[1];nt=hd[2];nc=hd[3];nl=hd[4]; P.resize(nv);N.resize(nv);A.resize(nv);UV.resize(nv*2);I.resize(nt*3);F.resize(nt);C.resize(nt);CT.resize(nc*5);L.resize(nl*12); fread(P.data(),12,nv,f);fread(N.data(),12,nv,f);fread(UV.data(),8,nv,f);fread(A.data(),12,nv,f);fread(I.data(),12,nt,f);fread(F.data(),4,nt,f);fread(C.data(),4,nt,f);fread(CT.data(),20,nc,f);fread(L.data(),48,nl,f); fclose(f);
  SUN=norm(V{.42f,.56f,.78f}); SUNE=V{5.2f,4.5f,3.5f};
  RTCDevice dev=rtcNewDevice(nullptr); sc=rtcNewScene(dev); rtcSetSceneFlags(sc,RTC_SCENE_FLAG_ROBUST); rtcSetSceneBuildQuality(sc,RTC_BUILD_QUALITY_HIGH); RTCGeometry g=rtcNewGeometry(dev,RTC_GEOMETRY_TYPE_TRIANGLE); for(u32 t=0;t<nt;t++)if(F[t]&1)map.push_back(t);
  float*vb=(float*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,12,nv); memcpy(vb,P.data(),nv*12); u32*ib=(u32*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,12,map.size()); for(size_t i=0;i<map.size();i++)memcpy(ib+i*3,&I[map[i]*3],12); rtcCommitGeometry(g);rtcAttachGeometry(sc,g);rtcCommitScene(sc);
  u32 M=S*S; vector<int> id(M,-1); D.assign(M,V{0,0,0});E=D;E2=D; AL=D;
  for(u32 t=0;t<nt;t++){ u32*i=&I[t*3]; V ng=norm(cross(P[i[1]]-P[i[0]],P[i[2]]-P[i[0]])); V nn=N[i[0]]+N[i[1]]+N[i[2]]; if(dot(ng,nn)<0)ng=ng*-1; float x[3],y[3]; for(int k=0;k<3;k++){x[k]=UV[i[k]*2];y[k]=UV[i[k]*2+1];}
    if(F[t]&4){ V ce0=(P[i[0]]+P[i[1]]+P[i[2]])*(1/3.f); int k=(int)y[0]*S+(int)x[0]; if(id[k]<0){ id[k]=T.size(); int*q=&CT[C[t]*5]; (void)q; T.push_back({ce0,{0,1,0},{0,0,0},1,t,1,1}); } else { Tx&z=T[id[k]]; z.p=z.p+ce0; z.w+=1; } AL[k]=A[i[0]]; continue; }
    float ar=(x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0]); if(fabsf(ar)<1e-9f)continue; int xa=floorf(min({x[0],x[1],x[2]})-.5f),xb=ceilf(max({x[0],x[1],x[2]})),ya=floorf(min({y[0],y[1],y[2]})-.5f),yb=ceilf(max({y[0],y[1],y[2]}));
    for(int Y=max(0,ya);Y<=min((int)S-1,yb);Y++)for(int X=max(0,xa);X<=min((int)S-1,xb);X++){ float px=X+.5f,py=Y+.5f; float b1=((px-x[0])*(y[2]-y[0])-(x[2]-x[0])*(py-y[0]))/ar,b2=((x[1]-x[0])*(py-y[0])-(px-x[0])*(y[1]-y[0]))/ar,b0=1-b1-b2; if(b0<-2e-3f||b1<-2e-3f||b2<-2e-3f)continue; int k=Y*S+X; if(id[k]>=0)continue; V p=P[i[0]]*b0+P[i[1]]*b1+P[i[2]]*b2,n=norm(N[i[0]]*b0+N[i[1]]*b1+N[i[2]]*b2),ce=(P[i[0]]+P[i[1]]+P[i[2]])*(1/3.f); V in=ce-p; float l=sqrtf(dot(in,in)); if(l>1e-5f)p=p+in*(min(.004f,l*.3f)/l); id[k]=T.size(); T.push_back({p,n,ng,1,t,1,0}); AL[k]=A[i[0]]; } }
  vector<u32> K(T.size()); for(u32 k=0;k<M;k++)if(id[k]>=0)K[id[k]]=k; for(auto&t:T)if(t.dot)t.p=t.p*(1/t.w);
  fprintf(stderr,"texels %zu occluders %zu\n",T.size(),map.size()); vector<float> bad(T.size(),0);
  par(T.size(),[&](u32 i){Rng r{i*747796405u+12345u|1u}; for(int k=0;k<4;k++)r.f(); D[K[i]]=direct(T[i],r);});
  for(int it=0;it<=iters;it++){ int n=it==iters?n1:n0; par(T.size(),[&](u32 i){Rng r{(i*2654435761u)^(u32)(it*9781+77)|1u}; for(int k=0;k<4;k++)r.f(); float b; if(it>0&&bad[i]>.7f)return; int*q=&CT[C[T[i].t]*5]; int m=(F[T[i].t]&8)?max(16,n/4):(it==iters&&min(q[2],q[3])<=4)?n*3:n; E2[K[i]]=gather(T[i],r,m,b); bad[i]=b;});
    vector<unsigned char> ok(M,0); for(u32 i=0;i<T.size();i++)ok[K[i]]=T[i].dot||bad[i]<.22f; if(it==0)dilate(D,ok); dilate(E2,ok); E=E2; double a=0; for(auto k:K)a+=E[k].y; fprintf(stderr,"it %d mean %g\n",it,a/K.size()); }
  vector<float> mask(M,0); for(auto k:K)mask[k]=1;
  f=fopen(day?"bake/day.raw":"bake/eve.raw","wb"); if(!day)for(u32 k=0;k<M;k++)E[k]=E[k]+D[k]; fwrite(E.data(),12,M,f);fwrite(AL.data(),12,M,f); fclose(f); vector<V> Q(M,V{0,-99,0}); for(u32 i=0;i<T.size();i++)if(!T[i].dot)Q[K[i]]=T[i].p; f=fopen("bake/pos.raw","wb"); fwrite(Q.data(),12,M,f); fclose(f); }
