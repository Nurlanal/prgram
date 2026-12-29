// İşıq hesablayıcısı: BVH + path tracing (3 səkmə). g++ -O3 -march=native -pthread
// bake classify DIR | bake light DIR SPP | bake volume DIR SPP
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <cstring>
#include <vector>
#include <string>
#include <thread>
#include <atomic>
#include <algorithm>
#include <cstdint>
using namespace std;
struct V{float x,y,z;V operator+(V b)const{return{x+b.x,y+b.y,z+b.z};}V operator-(V b)const{return{x-b.x,y-b.y,z-b.z};}V operator*(float k)const{return{x*k,y*k,z*k};}V operator*(V b)const{return{x*b.x,y*b.y,z*b.z};}V&operator+=(V b){x+=b.x;y+=b.y;z+=b.z;return*this;}float operator[](int i)const{return(&x)[i];}};
static float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}static float len(V a){return sqrtf(dot(a,a));}static V norm(V a){float l=len(a);return l>1e-12f?a*(1/l):V{0,1,0};}
struct Tri{V a,e1,e2,n,al;int ds;};struct Quad{V o,eu,ev,n;};struct Rect{int id,x,y,w,h;};
struct Light{V p,c;float d,r;int fire,direct;};struct Node{V lo,hi;int l,n;};
vector<Tri>T;vector<Node>N;vector<Quad>Q;vector<Light>L;vector<V>Ctr;V MOON=norm({17,46,22});
template<class X>vector<X>rd(string f){FILE*h=fopen(f.c_str(),"rb");if(!h){perror(f.c_str());exit(1);}fseek(h,0,SEEK_END);size_t s=ftell(h);rewind(h);vector<X>v(s/sizeof(X));if(fread(v.data(),sizeof(X),v.size(),h)!=v.size())exit(2);fclose(h);return v;}
template<class X>void wr(string f,const vector<X>&v){FILE*h=fopen(f.c_str(),"wb");fwrite(v.data(),sizeof(X),v.size(),h);fclose(h);}
struct Box{V lo{1e9,1e9,1e9},hi{-1e9,-1e9,-1e9};void add(V p){lo={min(lo.x,p.x),min(lo.y,p.y),min(lo.z,p.z)};hi={max(hi.x,p.x),max(hi.y,p.y),max(hi.z,p.z)};}void add(const Tri&t){add(t.a);add(t.a+t.e1);add(t.a+t.e2);}float area()const{V d=hi-lo;return d.x<0?0:d.x*d.y+d.y*d.z+d.z*d.x;}void add(const Box&b){add(b.lo);add(b.hi);}};
void build(int k,int s,int e){Box b,c;for(int i=s;i<e;i++){b.add(T[i]);c.add(T[i].a+(T[i].e1+T[i].e2)*(1/3.f));}N[k].lo=b.lo;N[k].hi=b.hi;if(e-s<=4){N[k].l=s;N[k].n=e-s;return;}
  float best=1e30;int ba=-1,bi=0;const int B=16;V ex=c.hi-c.lo;for(int a=0;a<3;a++){if(ex[a]<1e-6)continue;Box bb[B];int cn[B]={};for(int i=s;i<e;i++){float m=(T[i].a+(T[i].e1+T[i].e2)*(1/3.f))[a];int j=min(B-1,int((m-c.lo[a])/ex[a]*B));bb[j].add(T[i]);cn[j]++;}
    float ra[B];int rc[B];Box r;int n=0;for(int j=B-1;j>0;j--){if(cn[j])r.add(bb[j]);n+=cn[j];ra[j]=r.area();rc[j]=n;}Box l;n=0;for(int j=0;j<B-1;j++){if(cn[j])l.add(bb[j]);n+=cn[j];if(!n||!rc[j+1])continue;float q=l.area()*n+ra[j+1]*rc[j+1];if(q<best){best=q;ba=a;bi=j;}}}
  int m;if(ba<0)m=(s+e)/2;else{auto it=partition(T.begin()+s,T.begin()+e,[&](const Tri&t){float v=(t.a+(t.e1+t.e2)*(1/3.f))[ba];return min(B-1,int((v-c.lo[ba])/ex[ba]*B))<=bi;});m=it-T.begin();if(m==s||m==e)m=(s+e)/2;}
  int l=N.size();N.push_back({});N.push_back({});N[k].l=l;N[k].n=0;build(l,s,m);build(l+1,m,e);}
struct Hit{float t;int i;bool back;};
static bool trace(V o,V d,float mx,Hit&h,bool any){V iv{1/(fabsf(d.x)<1e-9f?1e-9f:d.x),1/(fabsf(d.y)<1e-9f?1e-9f:d.y),1/(fabsf(d.z)<1e-9f?1e-9f:d.z)};h.t=mx;h.i=-1;int st[64],sp=0;st[sp++]=0;
  auto bx=[&](const Node&n){float a=(n.lo.x-o.x)*iv.x,b=(n.hi.x-o.x)*iv.x,c=(n.lo.y-o.y)*iv.y,e=(n.hi.y-o.y)*iv.y,f=(n.lo.z-o.z)*iv.z,g=(n.hi.z-o.z)*iv.z;float t0=max(max(min(a,b),min(c,e)),max(min(f,g),0.f)),t1=min(min(max(a,b),max(c,e)),min(max(f,g),h.t));return t0<=t1?t0:1e30f;};
  while(sp){const Node&n=N[st[--sp]];if(n.n){for(int i=n.l;i<n.l+n.n;i++){const Tri&t=T[i];V p=cross(d,t.e2);float det=dot(t.e1,p);if(fabsf(det)<1e-12f)continue;float q=1/det;V s=o-t.a;float u=dot(s,p)*q;if(u<0||u>1)continue;V r=cross(s,t.e1);float v=dot(d,r)*q;if(v<0||u+v>1)continue;float k=dot(t.e2,r)*q;if(k>1e-4f&&k<h.t){h.t=k;h.i=i;if(any)return true;}}}
    else{float a=bx(N[n.l]),b=bx(N[n.l+1]);int f=n.l,g=n.l+1;if(a>b){swap(a,b);swap(f,g);}if(b<1e29f)st[sp++]=g;if(a<1e29f)st[sp++]=f;}}
  if(h.i>=0)h.back=!T[h.i].ds&&dot(T[h.i].n,d)>0;return h.i>=0;}
struct Rng{uint64_t s;float f(){s^=s<<13;s^=s>>7;s^=s<<17;return(s>>40)*(1.f/16777216.f);}};
static void onb(V n,V&a,V&b){a=fabsf(n.y)<.9f?norm(cross({0,1,0},n)):V{1,0,0};b=cross(n,a);if(fabsf(n.y)>=.9f){a=norm(cross(b,n));}}
static V cosd(V n,float u,float v){V a,b;onb(n,a,b);float r=sqrtf(u),p=6.2831853f*v;return norm(a*(r*cosf(p))+b*(r*sinf(p))+n*sqrtf(max(0.f,1-u)));}
static V sph(float u,float v){float z=1-2*u,r=sqrtf(max(0.f,1-z*z)),p=6.2831853f*v;return{r*cosf(p),z,r*sinf(p)};}
static float att(float d,float c){if(d>=c)return 0;float q=d/c;q*=q;q=1-q*q;return q*q/max(powf(d,1.7f),.01f);} // three.js: decay 1.7
// bir işıqdan şüalanma (kölgə ilə)
static float lit(const Light&l,V p,V n,Rng&R){V q=l.p+sph(R.f(),R.f())*l.r;V d=q-p;float D=len(d);if(D>=l.d||D<1e-4f)return 0;d=d*(1/D);float c=dot(n,d);if(c<=0)return 0;Hit h;if(trace(p,d,D-.02f,h,true))return 0;return c*att(D,l.d);}
static float moon(V p,V n,Rng&R){float c=dot(n,MOON);if(c<=0)return 0;V d=norm(MOON+sph(R.f(),R.f())*.018f);Hit h;return trace(p,d,400,h,true)?0:c;}
struct S5{V c{0,0,0};float f=0,s=0,m=0;};const float MW=1.5f;
// istiqamət boyunca gələn şüalanma/π → çıxış: albedo*E cəmi
static bool path(V o,V d,Rng&R,S5&o5){V th{1,1,1};for(int b=0;b<4;b++){Hit h;if(!trace(o,d,400,h,false)){if(d.y>0)o5.s+=dot(th,{.33f,.34f,.33f});return true;}if(h.back)return b>0;const Tri&t=T[h.i];if(b==3)return true;V n=dot(t.n,d)>0?t.n*-1:t.n;V p=o+d*h.t+n*.004f;th=th*t.al;
    float W=0,w[64];int m=min<int>(64,L.size());for(int i=0;i<m;i++){V e=L[i].p-p;float D=len(e),c=dot(n,e)/max(D,1e-4f);w[i]=c>0?c*att(D,L[i].d)*(L[i].c.x+L[i].c.y+L[i].c.z):0;W+=w[i];}
    if(W>0){float r=R.f()*W;int i=0;while(i<m-1&&(r-=w[i])>0)i++;if(w[i]>0){float e=min(lit(L[i],p,n,R)*W/w[i],60.f);if(L[i].fire)o5.f+=e*dot(th*L[i].c,{1,0,0})/max(L[i].c.x,1e-3f)*L[i].c.x;else o5.c+=th*L[i].c*e;}}
    o5.s+=dot(th,{.33f,.34f,.33f})*MW*moon(p,n,R);d=cosd(n,R.f(),R.f());o=p;}return true;}
template<class F>void par(int n,F f){atomic<int>k{0};vector<thread>t;int c=max(1u,thread::hardware_concurrency());for(int i=0;i<c;i++)t.emplace_back([&]{for(int j;(j=k++)<n;)f(j);});for(auto&x:t)x.join();}
int main(int c,char**v){string m=v[1],D=string(v[2])+"/";int spp=c>3?atoi(v[3]):64;auto tf=rd<float>(D+"tris.bin");for(size_t i=0;i+16<=tf.size();i+=16){float*p=&tf[i];Tri t;t.a={p[0],p[1],p[2]};t.e1=V{p[3],p[4],p[5]}-t.a;t.e2=V{p[6],p[7],p[8]}-t.a;V n=cross(t.e1,t.e2);if(len(n)<1e-10f)continue;t.n=norm(n);if(dot(t.n,{p[9],p[10],p[11]})<0)t.n=t.n*-1;t.al={p[12],p[13],p[14]};t.ds=p[15]>.5f;T.push_back(t);}
  auto qf=rd<float>(D+"quads.bin");for(size_t i=0;i+12<=qf.size();i+=12){float*p=&qf[i];Q.push_back({{p[0],p[1],p[2]},{p[3],p[4],p[5]},{p[6],p[7],p[8]},{p[9],p[10],p[11]}});}
  auto lf=rd<float>(D+"lights.bin");for(size_t i=0;i+10<=lf.size();i+=10){float*p=&lf[i];L.push_back({{p[0],p[1],p[2]},{p[3],p[4],p[5]},p[6],p[7],p[8]>.5f,p[9]>.5f});}
  N.reserve(T.size()*2);N.push_back({});build(0,0,T.size());fprintf(stderr,"tris %zu quads %zu lights %zu\n",T.size(),Q.size(),L.size());
  if(m=="classify"){auto ef=rd<float>(D+"eyes.bin");vector<V>E(ef.size()/3);memcpy(E.data(),ef.data(),E.size()*12);vector<uint8_t>cl(Q.size());
    par(Q.size(),[&](int i){Rng R{uint64_t(i)*7919+12345};const Quad&q=Q[i];V C=q.o+q.eu*.5f+q.ev*.5f;vector<pair<float,int>>o;for(size_t k=0;k<E.size();k++){V d=E[k]-C;if(dot(d,q.n)+len(q.eu)*.0f<=.02f)continue;o.push_back({len(d),(int)k});}sort(o.begin(),o.end());int n=o.size();float best=1e9;int tries=0;
      for(int a=0;a<n&&tries<420;a+=1+(a>40?a/40:0)){for(int s=0;s<3;s++,tries++){V p=q.o+q.eu*(.06f+.88f*R.f())+q.ev*(.06f+.88f*R.f())+q.n*.012f;V d=E[o[a].second]-p;float l=len(d);Hit h;if(!trace(p,d*(1/l),l,h,true)){best=o[a].first;break;}}if(best<1e8)break;}
      float md=1e9;if(best<1e8){V g=E[o[0].second]-q.o;float u=min(1.f,max(0.f,dot(g,q.eu)/dot(q.eu,q.eu))),w=min(1.f,max(0.f,dot(g,q.ev)/dot(q.ev,q.ev)));md=min(best,len(E[o[0].second]-(q.o+q.eu*u+q.ev*w)));}
      cl[i]=best>1e8?0:best<9||md<4?3:best<17?2:1;});
    wr(D+"cls.bin",cl);int n[4]={};for(auto x:cl)n[x]++;fprintf(stderr,"class %d %d %d %d\n",n[0],n[1],n[2],n[3]);return 0;}
  if(m=="light"){auto rf=rd<int>(D+"rects.bin");int W=rf[0],H=rf[1];vector<Rect>r((rf.size()-2)/5);memcpy(r.data(),&rf[2],r.size()*20);vector<float>o(size_t(W)*H*6,0.f);vector<uint8_t>ok(size_t(W)*H,0);atomic<int>dn{0};
    par(r.size(),[&](int k){const Rect&a=r[k];const Quad&q=Q[a.id];int n=a.w*a.h;vector<float>dir(n*6,0.f),in(n*6,0.f);vector<uint8_t>val(n,0);vector<const Light*>ll;V C=q.o+(q.eu+q.ev)*.5f;float R0=len(q.eu+q.ev)*.5f;for(auto&l:L)if(l.direct&&len(l.p-C)<l.d+R0&&dot(l.p-q.o,q.n)>-l.r)ll.push_back(&l);
      for(int y=0;y<a.h;y++)for(int x=0;x<a.w;x++){int i=y*a.w+x;Rng R{(uint64_t(a.id)*1000003u+i)*2654435761u+88172645463325252ull};for(int w=0;w<4;w++)R.f();S5 s,e;int good=0,gd=0;
        for(int j=0;j<spp;j++){auto cl=[](float f){return min(.997f,max(.003f,f));};float u=cl((x+R.f()-.5f)/(a.w-1)),w=cl((y+R.f()-.5f)/(a.h-1));V p=q.o+q.eu*u+q.ev*w+q.n*.006f;S5 t;float su=(j+R.f())/spp;if(!path(p,cosd(q.n,su,R.f()),R,t))continue;good++;float lm=max(t.c.x,max(t.c.y,t.c.z));if(lm>12)t.c=t.c*(12/lm);s.c+=t.c;s.f+=min(t.f,12.f);s.s+=t.s;
          if(j%4==0){gd++;for(auto l:ll){float g=lit(*l,p,q.n,R);if(l->fire)e.f+=g*l->c.x;else e.c+=l->c*g;}e.m+=moon(p,q.n,R)>0;}}
        if(good>spp/6&&gd){val[i]=1;float g=1.f/good,h=1.f/gd;float A[6]={e.c.x*h,e.c.y*h,e.c.z*h,e.f*h,0,e.m*h},B[6]={s.c.x*g,s.c.y*g,s.c.z*g,s.f*g,s.s*g,0};memcpy(&dir[i*6],A,24);memcpy(&in[i*6],B,24);}}
      // səs-küy təmizləmə (yalnız dolayı işıq) və etibarsız tekselləri doldurma
      vector<float>out(n*6,0.f);for(int y=0;y<a.h;y++)for(int x=0;x<a.w;x++){int i=y*a.w+x;if(!val[i])continue;float W2=0,ac[6]={};for(int v2=-3;v2<=3;v2++)for(int u=-3;u<=3;u++){int X=x+u,Y=y+v2;if(X<0||Y<0||X>=a.w||Y>=a.h||!val[Y*a.w+X])continue;const float*c1=&in[i*6],*c2=&in[(Y*a.w+X)*6];float df=fabsf(sqrtf(c1[4])-sqrtf(c2[4]))+fabsf(sqrtf(c1[1]+c1[3])-sqrtf(c2[1]+c2[3]));float w=expf(-(u*u+v2*v2)*.13f-df*5);W2+=w;for(int c=0;c<6;c++)ac[c]+=c2[c]*w;}for(int c=0;c<6;c++)out[i*6+c]=ac[c]/W2+dir[i*6+c];}
      for(int it=0;it<200;it++){vector<int>nw;for(int y=0;y<a.h;y++)for(int x=0;x<a.w;x++){int i=y*a.w+x;if(val[i])continue;float ac[6]={};int g=0;for(int v2=-1;v2<=1;v2++)for(int u=-1;u<=1;u++){int X=x+u,Y=y+v2;if(X<0||Y<0||X>=a.w||Y>=a.h||val[Y*a.w+X]!=1)continue;g++;for(int c=0;c<6;c++)ac[c]+=out[(Y*a.w+X)*6+c];}if(g){for(int c=0;c<6;c++)out[i*6+c]=ac[c]/g;nw.push_back(i);}}if(nw.empty())break;for(int i:nw)val[i]=1;}
      for(int y=0;y<a.h;y++)for(int x=0;x<a.w;x++){size_t t=size_t(a.y+y)*W+a.x+x;memcpy(&o[t*6],&out[(y*a.w+x)*6],24);ok[t]=1;}int z=++dn;if(z%2000==0)fprintf(stderr,"%d/%zu\n",z,r.size());});
    for(int it=0;it<3;it++){auto k=ok;for(int y=0;y<H;y++)for(int x=0;x<W;x++){size_t t=size_t(y)*W+x;if(k[t])continue;float ac[6]={};int g=0;for(int v2=-1;v2<=1;v2++)for(int u=-1;u<=1;u++){int X=x+u,Y=y+v2;if(X<0||Y<0||X>=W||Y>=H||!k[size_t(Y)*W+X])continue;g++;for(int c=0;c<6;c++)ac[c]+=o[(size_t(Y)*W+X)*6+c];}if(g){for(int c=0;c<6;c++)o[t*6+c]=ac[c]/g;ok[t]=1;}}}
    wr(D+"light.bin",o);return 0;}
  if(m=="volume"){const int nx=142,nz=212,ny=8;const float x0=-24,z0=-198;vector<float>o(size_t(nx)*ny*nz*6,0.f);vector<uint8_t>ok(size_t(nx)*ny*nz,0);
    par(ny*nz,[&](int k){int y=k/nz,z=k%nz;for(int x=0;x<nx;x++){size_t t=(size_t(y)*nz+z)*nx+x;Rng R{t*2654435761u+88172645463325252ull};S5 s;float mo=0;int g=0;V p0{x0+x+.5f,y<2?-3.3f+1.5f*y:.6f+1.5f*(y-2),z0+z+.5f};
      for(int j=0;j<spp;j++){V p=p0+V{R.f()-.5f,(R.f()-.5f)*.6f,R.f()-.5f}*.5f;S5 e;if(!path(p,sph((j+R.f())/spp,R.f()),R,e))continue;g++;float lm=max(e.c.x,max(e.c.y,e.c.z));if(lm>8)e.c=e.c*(8/lm);s.c+=e.c;s.f+=min(e.f,8.f);s.s+=e.s;mo+=moon(p,MOON,R)>0;}
      if(g>spp*.72f){ok[t]=1;float h=1.f/g;float A[6]={s.c.x*h,s.c.y*h,s.c.z*h,s.f*h,min(1.f,s.s*h*1.8f),mo*h};memcpy(&o[t*6],A,24);}}});
    for(int it=0;it<6;it++){auto k=ok;for(int y=0;y<ny;y++)for(int z=0;z<nz;z++)for(int x=0;x<nx;x++){size_t t=(size_t(y)*nz+z)*nx+x;if(k[t])continue;float ac[6]={};int g=0;for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c2=-1;c2<=1;c2++){int X=x+a,Y=y+b,Z=z+c2;if(X<0||Y<0||Z<0||X>=nx||Y>=ny||Z>=nz||(Y<2)!=(y<2))continue;size_t q=(size_t(Y)*nz+Z)*nx+X;if(!k[q])continue;g++;for(int c=0;c<6;c++)ac[c]+=o[q*6+c];}if(g){for(int c=0;c<6;c++)o[t*6+c]=ac[c]/g;ok[t]=1;}}}
    wr(D+"vol.bin",o);return 0;}
}
