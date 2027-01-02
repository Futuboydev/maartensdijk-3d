extern "C" void afstand2_batch(const double* x,const double* z,double px,double pz,double* uit,unsigned n){for(unsigned i=0;i<n;i++){double dx=x[i]-px,dz=z[i]-pz;uit[i]=dx*dx+dz*dz;}}
extern "C" int binnen_straal(const double* x,const double* z,double px,double pz,double r,unsigned n){if(!(r>0))return 0;for(unsigned i=0;i<n;i++){double dx=x[i]-px,dz=z[i]-pz;if(dx*dx+dz*dz<r*r)return 1;}return 0;}
