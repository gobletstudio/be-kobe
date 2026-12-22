// Local +Z faces the windscreen. Keep a clear gap between the shoulder
// of the seat and the head restraint, including on the lower rear bench.
export function makeUpholstery({ pad, line, box, patch, fabric, ink, chrome, gunmetal }) {
  // Loft horizontal sections. The wider wings wrap the centre panel at
  // the lumbar region, then taper away towards the shoulders.
  function cushion(x, y, z, rings, shell, insert = shell, cover) {
    const rows = rings.map(([dy, w, offset, d, wing = 0]) => {
      const point = (u, v) => [x + w * u, y + dy, z + offset + d * v]
      return [
        point(-0.64, 0.95),
        point(0, 1),
        point(0.64, 0.95),
        point(0.88, 0.74 + wing),
        point(1, 0),
        point(0.89, -0.77),
        point(0, -1),
        point(-0.89, -0.77),
        point(-1, 0),
        point(-0.88, 0.74 + wing),
        point(-0.64, 0.95),
      ]
    })
    if (cover) {
      patch(rows.slice(-4), cover, fabric)
      rows.length -= 3
    }
    if (shell === insert) patch(rows, shell, fabric)
    else {
      patch(
        rows.map((row) => row.slice(0, 3)),
        insert,
        fabric,
      )
      patch(
        rows.map((row) => row.slice(2)),
        shell,
        fabric,
      )
    }
    return rows
  }
  const back = [
    [-0.248, 0.205, -0.133, 0],
    [-0.219, 0.239, -0.137, 0.063, 0.46],
    [-0.118, 0.25, -0.151, 0.079, 0.57],
    [-0.026, 0.247, -0.166, 0.084, 0.52],
    [0.079, 0.232, -0.188, 0.078, 0.4],
    [0.18, 0.217, -0.204, 0.067, 0.16],
    [0.218, 0.185, -0.21, 0.051],
    [0.231, 0.148, -0.212, 0],
  ]
  const head = [
    [0.277, 0.088, -0.207, 0],
    [0.288, 0.121, -0.208, 0.052],
    [0.312, 0.139, -0.21, 0.072],
    [0.381, 0.133, -0.217, 0.079],
    [0.422, 0.118, -0.22, 0.064],
    [0.443, 0.092, -0.22, 0.042],
    [0.448, 0.067, -0.22, 0],
  ]
  function carSeat(x, y, z, model, front) {
    const [shell, insert, seam] = model.taxi
      ? [0x253041, 0x526173, 0xb6c9cf]
      : model.sport
        ? [0x242833, 0x434856, 0xb64d43]
        : model.suv
          ? [0x604539, 0xb08968, 0xe0c699]
          : model.van
            ? [0x383940, 0x82786c, 0xb9a791]
            : [0x303b47, 0x606d7a, 0x97abb6]
    pad(x, y - 0.27, z, 0.507, 0.115, 0.453, shell)
    pad(x, y - 0.218, z + 0.044, 0.344, 0.043, 0.366, insert, -0.027)
    const latch = x - Math.sign(x) * 0.271
    box(latch, y - 0.223, z - 0.049, 0.036, 0.111, 0.048, ink)
    box(latch, y - 0.165, z - 0.049, 0.026, 0.009, 0.035, 0xc83634)
    if (patch) {
      cushion(x, y, z, back, shell, insert)
      const rest = cushion(x, y, z, head, model.taxi ? 0xf2eee2 : shell, model.taxi ? 0xf2eee2 : insert)
      line(model.taxi ? 0xc6bba8 : insert, 0.004, rest[2].slice(4, 9), fabric)
    } else {
      pad(x, y - 0.018, z - 0.17, 0.483, 0.492, 0.145, shell, -0.17)
      pad(x, y + 0.36, z - 0.213, 0.264, 0.164, 0.153, insert, -0.09)
    }
    for (const side of [-1, 1]) {
      const rod = x + side * 0.071
      line(chrome, 0.014, [
        [rod, y + 0.217, z - 0.209],
        [rod, y + 0.298, z - 0.209],
      ])
      box(rod, y + 0.231, z - 0.209, 0.036, 0.009, 0.03, ink)
      line(
        seam,
        0.005,
        back.slice(1, -1).map(([h, w, o, d]) => [x + side * w * 0.64, y + h, z + o + d * 0.95]),
        fabric,
      )
    }
    // Map pocket with a contrasting welt on the back of each front seat.
    if (front) {
      pad(x, y - 0.039, z - 0.246, 0.338, 0.193, 0.027, shell, -0.17)
      line(
        seam,
        0.006,
        [
          [x - 0.156, y + 0.05, z - 0.273],
          [x, y + 0.039, z - 0.274],
          [x + 0.156, y + 0.05, z - 0.273],
        ],
        fabric,
      )
    }
  }
  const coach = [
    [1.396, 0.183, -0.157, 0],
    [1.472, 0.213, -0.165, 0.086, 0.24],
    [1.846, 0.215, -0.205, 0.098, 0.32],
    [1.965, 0.21, -0.213, 0.093, 0.19],
    [2.069, 0.197, -0.224, 0.084],
    [2.131, 0.17, -0.229, 0.062],
    [2.149, 0.145, -0.23, 0],
  ]
  function busSeat(x, z, id) {
    const [shell, insert] = [
      [0x214851, 0x398087],
      [0x243c5b, 0x476c90],
      [0x453345, 0x89505a],
    ][id % 3]
    box(x, 1.227, z, 0.107, 0.273, 0.246, ink, fabric)
    pad(x, 1.405, z, 0.43, 0.138, 0.441, shell)
    if (patch) cushion(x, 0, z, coach, shell, insert, 0xf3ecdd)
    else pad(x, 1.766, z - 0.193, 0.428, 0.77, 0.155, shell, -0.106)
    pad(x - Math.sign(x) * 0.212, 1.547, z - 0.001, 0.052, 0.06, 0.397, gunmetal)
  }
  return { carSeat, busSeat }
}
