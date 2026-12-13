# Application composition root

This is the only layer allowed to import multiple product modules. The route pages are thin. The server context is resolved from the signed demo session and the backend entitlement response; it is checked on protected pages and every backend call. Keep client registries in client components, and never pass functions from Server Components to Client Components.

- `access/`: verified session, context and demo access.
- `composition/`: server configuration timing adapter, lazy product selection and product host bindings.
- `api/`: protected BFF adapter and stateless business service wiring.

The numbered screen implementation lives in workspace/screens; the journey controller lives in workspace/workflows. Keep client imports away from server-only access and configuration modules.
