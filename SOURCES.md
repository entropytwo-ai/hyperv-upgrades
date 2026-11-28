# Sources cited in the guide

Primary vendor documentation linked from the page. Re-check each against the exact product versions in your environment.

## Microsoft
- Cluster OS Rolling Upgrade - https://learn.microsoft.com/en-us/windows-server/failover-clustering/cluster-operating-system-rolling-upgrade
- Update-ClusterFunctionalLevel - https://learn.microsoft.com/en-us/powershell/module/failoverclusters/update-clusterfunctionallevel
- Configure and manage quorum / witness - https://learn.microsoft.com/en-us/windows-server/failover-clustering/what-is-quorum-witness
- Suspend-ClusterNode - https://learn.microsoft.com/en-us/powershell/module/failoverclusters/suspend-clusternode
- Remove-ClusterNode - https://learn.microsoft.com/en-us/powershell/module/failoverclusters/remove-clusternode
- Clear-ClusterNode - https://learn.microsoft.com/en-us/powershell/module/failoverclusters/clear-clusternode
- Test-Cluster - https://learn.microsoft.com/en-us/powershell/module/failoverclusters/test-cluster
- Validate a failover cluster - https://learn.microsoft.com/en-us/troubleshoot/windows-server/high-availability/validate-hardware-failover-cluster
- Hyper-V checkpoints - https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/checkpoints
- Processor compatibility mode - https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/processor-compatibility-mode
- Upgrade VM configuration version (reference only; the guide says do NOT run Update-VMVersion) - https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/deploy/upgrade-virtual-machine-version-in-hyper-v-on-windows-or-windows-server
- Failover cluster accounts (CNO/VCO) - https://learn.microsoft.com/en-us/windows-server/failover-clustering/failover-cluster-accounts-overview

## StarWind
- VSAN best practices - https://www.starwindsoftware.com/best-practices/starwind-virtual-san-best-practices/
- HA best practices - https://www.starwindsoftware.com/resource-library/starwind-high-availability-best-practices/
- Restart/shutdown servers with StarWind VSAN installed - https://knowledgebase.starwindsoftware.com/maintenance/how-to-restartshutdown-servers-with-starwind-vsan-installed/
- Updating StarWind VSAN on a 2-node Hyper-V cluster - https://knowledgebase.starwindsoftware.com/maintenance/updating-starwind-vsan-windows-application-on-a-2-node-hyper-v-cluster-using-sccm/
- Cluster rolling upgrade (blog) - https://www.starwindsoftware.com/blog/cluster-rolling-upgrade-from-windows-server-2012-r2-to-windows-server-2016/
- Cluster validation with StarWind (older guide) - https://www.starwindsoftware.com/resource-library/creating-a-windows-server-2012-r2-failover-cluster-using-starwind-virtual-san/
- Certifications / support matrix - https://www.starwindsoftware.com/certifications
- Community forum thread referenced in the page - https://forums.starwindsoftware.com/viewtopic.php?t=5465

## Veeam
- Supported Hyper-V platforms - https://helpcenter.veeam.com/docs/vbr/userguide/platform_support_hv.html
- Hyper-V system requirements - https://helpcenter.veeam.com/docs/vbr/userguide/system_requirements_hv.html
- Backup job limitations (Hyper-V) - https://helpcenter.veeam.com/docs/vbr/userguide/backup_job_limitations_hv.html
- Replication limitations (Hyper-V) - https://helpcenter.veeam.com/docs/vbr/userguide/replica_limitations_hv.html
- Changed block tracking (RCT) - https://helpcenter.veeam.com/docs/vbr/userguide/changed_block_tracking_hv.html

## Main departures from the original draft (summary)
- Recursive `Remove-Item -Recurse -Force` of the Hyper-V `Snapshots Cache` folder removed; replaced with inspection-first checkpoint review.
- `Clear-ClusterNode -Force` made conditional (only if re-join fails due to stale config on an already-evicted node).
- Blanket "uncheck storage" during validation replaced with validation guidance per Microsoft/StarWind docs.
- StarWind services discovered with `Get-Service`, not hard-coded; full device sync verified before and after each node.
- Domain Admin not assumed; least-privilege requirements described.
- Witness placement and surviving-node capacity inspected, not assumed.
- Processor compatibility mode made conditional (only if live migration between hosts fails), not mandatory.
- `Update-VMVersion` appears only in a "Do NOT run" note; VM configuration version 8.0 is checked, not changed. Veeam compatibility with 8.0 must be verified for your Veeam version.
- `Update-ClusterFunctionalLevel` is behind an explicit irreversible-step gate (rollback boundary).
