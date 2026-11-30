// Legacy Before User Token Created hook.
// Device-based session restrictions have been removed. This no-op response
// clears the obsolete device_id claim if this hook is still configured.
Deno.serve(() => new Response(JSON.stringify({ claims: {} }), {
  headers: { 'Content-Type': 'application/json' },
}));
