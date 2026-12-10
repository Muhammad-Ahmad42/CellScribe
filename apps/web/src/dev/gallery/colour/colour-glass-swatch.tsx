export function ColourGlassSwatch() {
  return (
    <div className="relative h-(--doc-colour-swatch-height) overflow-hidden bg-night bg-(image:--doc-colour-ground) bg-cover bg-center bg-no-repeat">
      <div className="absolute inset-x-(--doc-colour-glass-inset-inline) top-(--doc-colour-glass-inset-top) bottom-(--doc-colour-glass-inset-bottom) rounded-(--doc-colour-glass-radius) glass bg-(--doc-colour-glass-fill) shadow-(--doc-colour-glass-shadow)" />
    </div>
  );
}
// The image swatch of the Palette: the ground image with a 70% glass panel on it.
