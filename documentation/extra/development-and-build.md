---
title: Development and build workflow
category: developers
keywords: [developer, build, podman, Debian trixie, QEMU, tests, contribute]
source: Project README.md and build/ documentation
---

# Development and build workflow

This page summarizes the build instructions in the project README. It is intended for contributors who already have a Linux development environment. The exact build state can change; consult the README and build scripts in the checkout you are using.

## Documented host tools

The README lists rootless Podman, QEMU with KVM, `qemu-img`, OVMF firmware, `curl`, `openssl`, `ssh` and Python 3. It says builds run inside a Debian trixie container. The source checkout may have additional requirements; check the current scripts before running a target.

## Main documented commands

```bash
make container        # build the Debian trixie build image
make repo             # build packages and a signed local repository
make iso ARCH=amd64   # build the live and install ISO
make test-boot        # boot the ISO in QEMU (UEFI and BIOS)
make help             # list available targets
```

The README says generated files, caches and test virtual machines are kept under the ignored `out/` directory. Development keys and passwords are generated below `~/.local/share/selvara-dev/`; they must not be copied into source control or shared logs.

## Read before building

1. Read the root `AGENTS.md` and the relevant package guidance.
2. Read `docs/decisions.md` and the specification for the component you are changing.
3. Check `git status` so existing work remains intact.
4. Read the target recipe and its prerequisites; do not assume every make target is safe or available in every environment.
5. Use disposable virtual machines for installer, storage, migration, driver and rollback testing.
6. Record the exact command, result, artifact identity and gaps. Keep automated, virtual-machine and physical-hardware evidence separate.

These are documentation-based contributor reminders. They do not mean this manual has built the operating system or run its full release suite.

## Build evidence and known environment limits

The current checkout’s ledger records release work that is incomplete and environment-blocked in places. In particular, the project’s earlier official ISO build encountered a rootless Podman `newuidmap` permission failure. Do not treat that historical result as a current build attempt or as proof that all later builds fail; inspect the latest evidence in the ledger.
