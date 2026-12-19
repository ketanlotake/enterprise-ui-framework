# Application composition root

This is the only layer allowed to import multiple product modules. The route pages are thin and own the scoped provider after access succeeds. The server context is resolved from the signed demo session and the backend entitlement response; it is checked on protected pages and every backend call. Keep client registries in client components, and never pass functions from Server Components to Client Components.

- `access/`: verified session, shared server-only context resolution and demo access.
- `composition/`: page-scoped workspace provider, server configuration timing adapter, lazy product selection and product host bindings.
- `api/`: protected BFF adapter and stateless business service wiring.

The numbered screen implementation lives in app/screens; the processDefinition controller lives in workspace/workflows. Keep client imports away from server-only access and configuration modules.
