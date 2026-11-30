---
title: Release status and evidence
category: project-status
keywords: [status, Beta 1, release candidate, ledger, evidence, testing, hardware]
source: README.md, docs/beta1-spec.md, local/canopy-beta1-rc/ledger.md, docs/hardware-support.md
---

# Release status and evidence

The project README identifies SelvaraOS Canopy Beta 1 as a beta for trying the system and reporting problems. The findings ledger says the Beta 1 release candidate is **not ready**. The project specification says the release is gated on implementation and verification of its requirements. A public beta label is not a claim that the release candidate is complete.

## Evidence types

| Evidence | What it can show | What it cannot show by itself |
|---|---|---|
| Source inspection | Relevant code, configuration or package files exist. | That the behavior works when installed or under real use. |
| Automated test | The tested cases passed in the test environment. | Cases the test does not cover, or physical hardware behavior. |
| Virtual machine | Boot, packaging, many integration paths and emulated devices. | That Intel, AMD or NVIDIA drivers control real graphics hardware. |
| Physical computer | Behavior on that particular hardware and setup. | Behavior on every model, driver and firmware configuration. |
| Specification or plan | Intended behavior or planned work. | That implementation is complete. |

## Hardware status labels

The project hardware-support page uses **hardware**, **VM** and **paper** levels. “Hardware” means observed on a real computer; “VM” means observed in QEMU; “paper” means inferred from package contents or source research. The page itself lists open real-hardware checks. Keep these levels intact when summarizing compatibility.

## Findings ledger

The execution ledger is the current place to check open findings and evidence. It contains statuses such as `OPEN`, `IN_PROGRESS`, `NEEDS_REAL_HARDWARE`, `BLOCKED_BY_ENVIRONMENT` and `NEEDS_OWNER_DECISION`. A status is attached to a finding, not to the whole package or product. Read each finding’s evidence and remaining risk before describing the result.

## This manual’s limits

This edition imports 33 English user guides and adds source-based orientation pages. It does not audit every source file, test every feature, reproduce every ledger finding, or prove that each guide matches the latest installed interface. The full component-by-component implementation and verification state remains in the source tree, tests and findings ledger.
