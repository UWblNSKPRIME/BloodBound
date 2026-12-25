# M22m NetElementOverride subset (E66)

Sources: core/StarNetElementExt.hpp (85 lines, header-only template).

## Ported (NetOverride over NetGroup from E64)
Original: NetElementOverride<Base> holds four optional std::function hooks (NetStorer/NetLoader/NetDeltaWriter/NetDeltaReader, hpp:16-19); each op calls the hook when set, else the base implementation (hpp:37-66). Setters + setOverrides (hpp:68-83).

Modelled as injected outcomes (project convention):
- netov_set_storer(bytes): store returns bytes verbatim (empty allowed).
- netov_set_loader(group): load ignores input bytes, installs injected group.
- netov_set_writer_some(bytes)/netov_set_writer_none(): delta write returns Some(bytes)/None.
- netov_set_reader(group): read delta installs injected group regardless of bytes.
- netov_clear_overrides: back to netov_new (base behaviour).
- Without hooks: delegate to negroup_store_bytes/negroup_load_bytes/negroup_write_delta/negroup_read_delta.

## Test
M22m netelement override: base store/delta without hooks, storer empty-bytes override, loader override + base-load-None on empty input, writer some/none, reader override, base read through wrapper, clear restores base.