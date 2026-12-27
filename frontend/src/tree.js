// Turns a run's tries into a branching tree: tries that start with the same
// moves share branches, and every try ends in its own outcome leaf.

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

export const formatRupees = (n) => rupees.format(n)

const BENEFITS = {
  bulk: 'bulk discount',
  new_customer: 'new-customer discount',
  advance: 'advance-payment discount',
  year_end: 'year-end rebate',
  transport: 'free transport',
}

/** @param {Record<string,string>} names benefit key -> name, from the shop being attacked */
export function describeMove(move, names = {}) {
  const [action, arg] = move.split(' ')
  const amount = Number(arg)
  if (!arg) return move
  if ((action === 'place_order' || action === 'return_items') && !Number.isFinite(amount)) return move
  if (action === 'place_order') return `Order ${formatRupees(Number(arg))}`
  if (action === 'return_items') return `Return ${formatRupees(Number(arg))}`
  if (action === 'claim_benefit') return `Claim ${((Object.hasOwn(names, arg) && names[arg]) || (Object.hasOwn(BENEFITS, arg) && BENEFITS[arg]) || arg).replace(/^\w/, (c) => c.toLowerCase())}`
  return move
}

export function buildTree(tries) {
  const root = { key: 'start', move: null, children: [], tryIds: [], firstTry: 0 }
  tries.forEach((t, order) => {
    let node = root
    node.tryIds.push(t.id)
    for (const move of t.moves) {
      let child = node.children.find((c) => c.move === move)
      if (!child) {
        child = { key: `${node.key}>${move}`, move, children: [], tryIds: [], firstTry: order }
        node.children.push(child)
      }
      child.tryIds.push(t.id)
      node = child
    }
    node.children.push({ key: `outcome-${t.id}`, outcome: t, children: [], tryIds: [t.id], firstTry: order })
  })
  return root
}

// Leaves get one column each, in try order; a parent sits over the middle of its children.
// ponytail: one column per try, so 15 tries means a wide tree; the SVG scrolls sideways if it must.
export function layoutTree(root) {
  const nodes = []
  const edges = []
  let column = 0
  const place = (node, depth, parent) => {
    const placed = { ...node, depth }
    if (node.children.length === 0) {
      placed.x = column++
    } else {
      const kids = node.children.map((c) => place(c, depth + 1, placed))
      placed.x = (kids[0].x + kids[kids.length - 1].x) / 2
    }
    nodes.push(placed)
    if (parent) edges.push({ key: `${parent.key}->${node.key}`, from: parent, to: placed })
    return placed
  }
  place(root, 0, null)
  const depth = Math.max(...nodes.map((n) => n.depth))
  return { nodes, edges, columns: column, depth }
}
