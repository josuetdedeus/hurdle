const url = 'https://mcp.atlassian.com/forge/86ef8c82-251e-4857-95fa-67837e29e99b';
const r = await fetch(url, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
  },
  body: JSON.stringify({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion: '2025-03-26',
      capabilities: {},
      clientInfo: { name: 'hurdle-v6-mcp-client', version: '1.0.0' },
    },
  }),
});
console.log('POST status:', r.status);
const www = r.headers.get('www-authenticate') || '';
console.log('WWW-Authenticate:', www);
console.log('Body:', (await r.text()).slice(0, 400));

const m = www.match(/resource_metadata="([^"]+)"/);
if (m) {
  const metaResp = await fetch(m[1]);
  const meta = await metaResp.json();
  console.log('Protected Resource Meta:', JSON.stringify(meta, null, 2));
  if (meta.authorization_servers?.[0]) {
    const base = meta.authorization_servers[0].replace(/\/$/, '');
    const asResp = await fetch(`${base}/.well-known/oauth-authorization-server`);
    const asMeta = await asResp.json();
    console.log('Auth Server Meta:', JSON.stringify(asMeta, null, 2));
  }
}
