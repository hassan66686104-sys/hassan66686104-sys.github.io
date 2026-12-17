// Adapter for pptx-preview 1.0.7. Only shape-triggered Entrance visibility
// actions (Appear/Fade) are mapped. No PowerPoint scripts or links are executed.
const list = v => Array.isArray(v) ? v : v ? [v] : []
function find(root, name, depth = 0) {
  if (!root || typeof root !== 'object' || depth > 48) return []
  const out = []
  for (const [k,v] of Object.entries(root)) {
    if (k === name) out.push(...list(v))
    if (k !== 'attrs') for (const child of list(v)) out.push(...find(child,name,depth+1))
  }
  return out
}
const shapeTarget = n => n?.['p:tgtEl']?.['p:spTgt']?.attrs?.spid
const shapeId = node => {
  const source = node?.source
  if (!source) return null
  for (const k of ['p:nvSpPr','p:nvGrpSpPr','p:nvPicPr','p:nvCxnSpPr','p:nvGraphicFramePr']) {
    const id=source[k]?.['p:cNvPr']?.attrs?.id
    if (id != null) return String(id)
  }
  return null
}
function reveals(slide) {
  const timing = slide?.source?.['p:sld']?.['p:timing']
  const result = new Map()
  for (const seq of find(timing,'p:cTn').filter(n=>n.attrs?.nodeType==='interactiveSeq')) {
    const conditions = list(seq['p:stCondLst']?.['p:cond'])
    if(conditions.length!==1 || conditions[0].attrs?.evt!=='onClick') continue
    const from=shapeTarget(conditions[0]); if (!from) continue
    const effects = find(seq['p:childTnLst'],'p:cTn').filter(n => n.attrs?.nodeType === 'clickEffect')
    if (effects.length !== 1) continue // repeated-trigger sequences do not map to a single reveal
    for (const e of find(seq['p:childTnLst'],'p:cTn')) {
      if (e.attrs?.presetClass!=='entr' || !['1','10'].includes(String(e.attrs?.presetID)) || !['clickEffect','withEffect'].includes(e.attrs?.nodeType)) continue
      const c=list(e['p:stCondLst']?.['p:cond']); if(c.some(t=>t.attrs?.delay!=='0')) continue
      for (const set of find(e['p:childTnLst'],'p:set')) {
        const b=set['p:cBhvr']; const to=shapeTarget(b)
        const attr=b?.['p:attrNameLst']?.['p:attrName'];
        const attrText=typeof attr==='string'?attr:attr?.text ?? attr?.textContent ?? attr?.value
        if (!to || to===from || attrText!=='style.visibility' || set['p:to']?.['p:strVal']?.attrs?.val!=='visible') continue
        const effect=find(e['p:childTnLst'],'p:animEffect').find(x=>x.attrs?.transition==='in' && x.attrs?.filter==='fade' && shapeTarget(x['p:cBhvr'])===to)
        const duration=Math.max(0,Math.min(2000,Number(effect?.['p:cBhvr']?.['p:cTn']?.attrs?.dur)||0))
        const row=result.get(String(from)) || new Map()
        row.set(String(to),duration); result.set(String(from),row)
      }
    }
  }
  return result
}
export function installPptxReveal(preview, host) {
  const render=preview.htmlRender
  if(typeof render?._renderNode!=='function'||typeof render.renderSlide!=='function') return
  const drawNode=render._renderNode, drawSlide=render.renderSlide
  let current, actions, nodes
  render._renderNode=function(node) {
    const el=drawNode.call(this,node)
    if(actions?.size && el instanceof HTMLElement && node.ctx===current) {
      const id=shapeId(node); if(id) nodes.set(id,el)
    }
    return el
  }
  render.renderSlide=function(index) {
    current=preview.pptx?.slides?.[index]; actions=reveals(current); nodes=new Map()
    drawSlide.call(this,index)
    if (!actions.size) return
    for (const [from,dests] of actions) {
      const trigger=nodes.get(from); if (!trigger) continue
      const targets=[...dests].filter(([id])=>nodes.has(id))
      if (!targets.length) continue
      trigger.dataset.boardPptxTrigger='true'
      for (const [id] of targets) { const target=nodes.get(id); target.style.visibility='hidden'; target.dataset.boardPptxReveal='hidden' }
      trigger.addEventListener('sc-pptx-reveal',()=>{
        for(const [id,duration] of targets) {
          const target=nodes.get(id)
          if(target.dataset.boardPptxReveal!=='hidden') continue
          target.style.visibility=''; target.dataset.boardPptxReveal='shown'
          if(duration && !matchMedia('(prefers-reduced-motion: reduce)').matches) target.animate?.([{opacity:0},{opacity:1}],{duration})
        }
      })
    }
  }
  // preview() paints slide zero before the adapter can attach. Rebuild only if
  // this deck's active slide contains recognized reveal actions.
  if (reveals(preview.pptx?.slides?.[preview.currentIndex]).size && host.isConnected) preview.renderSingleSlide(preview.currentIndex)
}
export function handlePptxReveal(host, e) {
  if (!host) return false
  const trigger=document.elementsFromPoint(e.clientX,e.clientY).map(n=>n.closest('[data-board-pptx-trigger]')).find(n=>n&&host.contains(n))
  if (!trigger) return false
  trigger.dispatchEvent(new Event('sc-pptx-reveal'))
  return true
}
