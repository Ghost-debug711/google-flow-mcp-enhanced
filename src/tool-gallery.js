import { FlowError } from './errors.js';

const aliases = {
  image_extractor: ['Image Extractor', 'Extract Images', 'Extract Image', 'Image Extraction'],
  svg_editor: ['SVG Editor', 'Edit SVG', 'SVG Code Editor'],
};
const normalize = s => s.trim().replace(/\s+/g, ' ').toLowerCase();
const fail = message => { throw new FlowError('BAD_INPUT', message); };
const project = url => url.match(/^https:\/\/flow\.google\.com\/project\/[^/?#]+/)?.[0];

// Never use ensureProject here. It navigates away from the editor and may create a project.
async function gallery(page) {
  const root = project(page.url());
  if (!root) fail('Open an existing Flow project with flow_open_project first.');
  const current = page.url().split(/[?#]/)[0].replace(/\/$/, '');
  if (current === root + '/tools') return root;
  if (current !== root) fail('Finish any unsaved edits and return to the project grid or Tools gallery first.');
  const nav = page.getByRole('link', {name: /^(?:custom |project )?tools$/i})
    .or(page.getByRole('tab', {name: /^tools$/i}))
    .or(page.getByRole('button', {name: /^(?:open )?(?:custom )?tools$/i}));
  await nav.first().waitFor({timeout: 8000}).catch(() => fail('Tools is unavailable here. Open the Tools gallery in Flow and retry.'));
  const visible = nav.filter({visible:true});
  if (await visible.count() !== 1) fail('Multiple Tools controls. Open the Tools gallery manually.');
  const href = await visible.getAttribute('href');
  if (href && new URL(href, root).href.replace(/\/$/, '') !== root + '/tools') fail('Unexpected Tools destination.');
  await visible.click({timeout: 5000});
  await page.waitForURL(url => url.origin + url.pathname.replace(/\/$/, '') === root + '/tools',
    {timeout: 8000}).catch(() => fail('Could not verify the project Tools gallery. Check flow_screenshot.'));
  return root;
}

// Only explicit gallery cards or project tool links qualify. Never press arbitrary actions.
function cards(page) {
  return page.locator('a[href*="/tools/"], a[href^="tools/"], flow-tool-card, flow-tool-tile, [data-tool-name], [data-testid="tool-card"], [role="listitem"] button[aria-label^="Open tool"], button[aria-label^="Open tool:"]').filter({visible:true});
}

async function entries(page, root) {
  const list = cards(page);
  await list.first().waitFor({timeout: 8000}).catch(() => fail('No visible tool cards found. Check the Tools tab, project access and flow_screenshot.'));
  return list.evaluateAll((nodes, base) => nodes.flatMap((el, index) => {
    if (nodes.some(parent => parent !== el && parent.contains(el))) return [];
    const link = el.matches('a') ? el : el.querySelector('a[href*="/tools/"], a[href^="tools/"]');
    if (link && (!link.href.startsWith(base + '/tools/') || link.target && link.target !== '_self')) return [];
    const title = el.querySelector('h1,h2,h3,h4,[role="heading"],[data-tool-title]');
    const name = (el.dataset.toolName || title?.textContent || el.getAttribute('aria-label') || el.innerText.split('\n')[0])
      .replace(/^open tool[: ]+|^open /i, '').trim().replace(/\s+/g,' ');
    return name && name.length <= 120 ? [{name, index, href:link?.href}] : [];
  }), root);
}

export async function browseTools(page, {name, query = ''} = {}) {
  const root = await gallery(page);
  const items = await entries(page, root);
  if (!items.length) fail('No recognized project tools. Inspect the gallery with flow_screenshot.');
  if (!name) return {
    visible_tools: items.map(i=>i.name).filter(n=>normalize(n).includes(normalize(query))),
    matches: Object.fromEntries(Object.entries(aliases).map(([id, names]) =>
      [id, items.filter(i=>names.map(normalize).includes(normalize(i.name))).map(i=>i.name)])),
  };
  const names = Object.hasOwn(aliases,name) ? aliases[name] : [name];
  const matches = items.filter(item => names.map(normalize).includes(normalize(item.name)));
  if (matches.length !== 1) fail(matches.length ? 'Ambiguous tool name. Select it in Flow.' : 'No matching visible tool. Use flow_list_tools to see available names.');
  const item = matches[0];
  if (item.href) {
    await page.goto(item.href, {waitUntil:'domcontentloaded',timeout:15000});
    if (page.url().split(/[?#]/)[0] !== item.href.split(/[?#]/)[0]) fail('Tool redirected. Check Flow access.');
  } else {
    const card = cards(page).nth(item.index);
    const open = card.getByRole('button',{name:/^open(?: tool)?$/i});
    const button = await open.count() === 1 ? open : card;
    const current = (await entries(page, root)).find(i=>i.index === item.index);
    if (current?.name !== item.name || !await button.evaluate(el=>el.matches('button') && !el.form && (/^open(?: tool)?$/i.test(el.innerText.trim()) || /^open tool[: ]/i.test(el.getAttribute('aria-label') || ''))))
      fail('No unambiguous Open button. Open this tool manually.');
    await button.click({timeout:5000});
    await page.waitForURL(url => url.href.startsWith(root+'/tools/') && project(url.href) === root,
      {timeout:8000}).catch(()=>fail('Could not verify the editor opened. Inspect flow_screenshot before retrying.'));
  }
  await page.bringToFront();
  return {opened:item.name, ...await inspectEditor(page)};
}

export async function inspectEditor(page) {
  const root = project(page.url());
  if (!root || !page.url().startsWith(root+'/tools/')) fail('Open a project tool first.');
  await page.locator('main button,main input,textarea,[role="textbox"],iframe').first().waitFor({timeout:3000}).catch(()=>{});
  const controls = await page.locator('button,input:not([type=hidden]),textarea,select,[role=button],[role=textbox]').filter({visible:true})
    .evaluateAll(nodes=>nodes.slice(0,80).map(el=>({
      type:el.getAttribute('role') || el.type || el.localName,
      label:(el.getAttribute('aria-label') || el.labels?.[0]?.innerText || el.placeholder || (el.matches('button,[role=button]') ? el.innerText : '') || '').trim().slice(0,100),
      disabled:el.matches(':disabled,[aria-disabled=true]'),
    })));
  return {controls, note:'Visible controls only. No tool execution or generation requested.'};
}
