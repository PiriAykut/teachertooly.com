// Rocks and how each turns into another.
// kind: magma, igneous, sediment, sedimentary or metamorphic; ways: process → what it becomes.
export const rocks = {
  magma: { kind: "magma", ways: { coolFast: "basalt", coolSlow: "granite" } },
  basalt: { kind: "igneous", ways: { weather: "sediment", heat: "greenschist", melt: "magma" } },
  granite: { kind: "igneous", ways: { weather: "sediment", heat: "gneiss", melt: "magma" } },
  sediment: { kind: "sediment", ways: { cement: "sandstone", shells: "limestone" } },
  sandstone: { kind: "sedimentary", ways: { weather: "sediment", heat: "quartzite", melt: "magma" } },
  limestone: { kind: "sedimentary", ways: { weather: "sediment", heat: "marble" } },
  marble: { kind: "metamorphic", ways: { weather: "sediment" } },
  gneiss: { kind: "metamorphic", ways: { weather: "sediment", melt: "magma" } },
  quartzite: { kind: "metamorphic", ways: { weather: "sediment", melt: "magma" } },
  greenschist: { kind: "metamorphic", ways: { weather: "sediment", melt: "magma" } },
};
export const ids = Object.keys(rocks);
export const processes = ["coolFast", "coolSlow", "weather", "cement", "shells", "heat", "melt"];
