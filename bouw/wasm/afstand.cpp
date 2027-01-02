// Gebatchte gekwadrateerde afstanden in het XZ-vlak.
// Aanroeper levert geldige buffers met minstens n elementen.
extern "C" void afstand2_batch(const double* x, const double* z,
                              double px, double pz, double* uit,
                              unsigned n) {
    for (unsigned i = 0; i < n; ++i) {
        const double dx = x[i] - px;
        const double dz = z[i] - pz;
        uit[i] = dx * dx + dz * dz;
    }
}
