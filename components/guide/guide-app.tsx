'use client'

import { GuideProvider, useGuide } from './guide-context'
import { SettingsPanel } from './settings-panel'
import { PhaseNav } from './phase-nav'
import { Cmd, Gate, InfoBox, Phase } from './ui-blocks'
import { psQuote } from '@/lib/validation'

/* ═══════════════════════════════════════════════════════
   MAIN GUIDE CONTENT
   ═══════════════════════════════════════════════════════ */

function Content() {
  const { settings: s, errors: e, cl, toggleCl } = useGuide()
  const pq = psQuote
  // validity shorthands
  const vc = !e.cluster
  const v1 = !e.node1
  const v2 = !e.node2
  const va = !e.syncAlias
  const vp = !e.backupPath
  const vd = !e.cutoffDate
  const vAll = !e.cluster && !e.node1 && !e.node2 && !e.nodesDiffer && !e.syncAlias && !e.backupPath && !e.cutoffDate

  return (
    <div>
<Phase id="phase-0" num="0" title="Pre-flight Inspection & Backups">
  <p className="text-muted-foreground mb-6 leading-relaxed">
    Run all inspection commands from <strong>both</strong> nodes before beginning. Resolve every issue first.
    A rolling upgrade from Windows Server 2016 to 2019 is supported via
    {' '}<a href="https://learn.microsoft.com/en-us/windows-server/failover-clustering/cluster-operating-system-rolling-upgrade" target="_blank" rel="noopener" className="text-primary underline">Cluster OS Rolling Upgrade</a>.
    Microsoft recommends completing the upgrade within four weeks of entering mixed-OS mode.
  </p>

  <Cmd badge="readonly" title="Cluster health & functional level" valid={vc}
    cmd={`# All nodes should show Up\nGet-ClusterNode -Cluster ${pq(s.cluster)}\n\n# Functional level should be 8 (Server 2016)\nGet-Cluster -Name ${pq(s.cluster)} | Select-Object Name, ClusterFunctionalLevel`}>
    <p>Verify every node is <strong>Up</strong> and functional level is <strong>8</strong>.
      {' '}<a href="https://learn.microsoft.com/en-us/powershell/module/failoverclusters/update-clusterfunctionallevel" target="_blank" rel="noopener">[MS Learn]</a></p>
  </Cmd>

  <Cmd badge="readonly" title="Quorum & witness" valid={vc}
    cmd={`Get-ClusterQuorum -Cluster ${pq(s.cluster)}\n\n# Which node owns core cluster resources?\nGet-ClusterGroup -Cluster ${pq(s.cluster)} -Name 'Cluster Group' |\n    Select-Object Name, OwnerNode, State`}>
    <p>A two-node cluster <strong>must</strong> have a reachable witness (disk or file share) when one node is offline.
      Verify witness health and reachability from each node.
      {' '}<a href="https://learn.microsoft.com/en-us/windows-server/failover-clustering/what-is-quorum-witness" target="_blank" rel="noopener">[MS Learn: Quorum]</a></p>
  </Cmd>

  <Cmd badge="readonly" title="StarWind VSAN service discovery"
    cmd={`# Discover StarWind services — do NOT hardcode service names\nGet-Service | Where-Object {\n    $_.Name -match 'StarWind' -or\n    $_.DisplayName -match 'StarWind'\n} | Format-Table Status, Name, DisplayName`}>
    <p>Record the actual service name(s). Verify <strong>all</strong> StarWind HA devices report <strong>Synchronized</strong> in the StarWind Management Console.
      Do not proceed if any device is Synchronizing.
      {' '}<a href="https://www.starwindsoftware.com/best-practices/starwind-virtual-san-best-practices/" target="_blank" rel="noopener">[StarWind best practices]</a></p>
  </Cmd>

  <Cmd badge="readonly" title="VM checkpoints & merge state"
    cmd={`# List all VM checkpoints — inspect, do NOT delete\nGet-VMSnapshot -VMName * |\n    Format-Table VMName, Name, CreationTime, SnapshotType\n\n# Check for AVHDX merge operations in progress\nGet-StorageJob`}>
    <p>If checkpoints exist, determine whether they are Veeam-managed or manual. Remove checkpoints only via Hyper-V Manager or Veeam — allow merges to complete.
      Wait for all storage jobs to finish before proceeding.</p>
  </Cmd>

  <Cmd badge="readonly" title="Snapshots Cache size"
    cmd={`$cache  = 'C:\\ProgramData\\Microsoft\\Windows\\Hyper-V\\Snapshots Cache'\n$cutoff = [datetime]'2026-09-30'\n\nif (Test-Path $cache) {\n    $f   = @(Get-ChildItem $cache -Recurse -File -Force -ErrorAction SilentlyContinue)\n    $old = @($f | Where-Object { $_.LastWriteTime -lt $cutoff })\n    [pscustomobject]@{\n        Node        = $env:COMPUTERNAME\n        Files       = $f.Count\n        SizeGB      = [math]::Round((($f | Measure-Object Length -Sum).Sum / 1GB), 2)\n        OlderFiles  = $old.Count\n        OlderSizeGB = [math]::Round((($old | Measure-Object Length -Sum).Sum / 1GB), 2)\n        Cutoff      = $cutoff.ToString('yyyy-MM-dd')\n    }\n} else {\n    [pscustomobject]@{\n        Node = $env:COMPUTERNAME; Files = 0; SizeGB = 0\n        OlderFiles = 0; OlderSizeGB = 0; Cutoff = $cutoff.ToString('yyyy-MM-dd')\n    }\n}`}>
    <p>Measure the cache on <strong>both</strong> <code>{s.node1}</code> and <code>{s.node2}</code>.
      This folder accumulates orphaned checkpoint and Resilient Change Tracking (RCT) data and can grow to many
      gigabytes. The <code>OlderSizeGB</code> column is what the next step reclaims — everything last written
      before <strong>2026-09-30</strong>.</p>
  </Cmd>

  <Cmd badge="readonly" title="Pre-check before clearing the cache" valid={vc}
    cmd={`# Guard 1 — no checkpoints may exist anywhere\n$snaps = @(Get-VMSnapshot -VMName * -ErrorAction SilentlyContinue)\n"Checkpoints: $($snaps.Count)"\n\n# Guard 2 — no storage jobs still running\n$jobs = @(Get-StorageJob -ErrorAction SilentlyContinue)\n"Storage jobs: $($jobs.Count)"\n\n# Guard 3 — no VM disk may live inside the cache folder\n$cache = 'C:\\ProgramData\\Microsoft\\Windows\\Hyper-V\\Snapshots Cache'\n$refs  = @(Get-VM | Get-VMHardDiskDrive |\n    Where-Object { $_.Path -like "$cache*" } |\n    Select-Object -ExpandProperty Path)\n"VM disks in cache: $($refs.Count)"\n$refs`}>
    <p>All three counts must be <strong>0</strong> before running the clear step. If any is non-zero, stop:
      merge or remove the checkpoints through Hyper-V Manager or Veeam, wait for storage jobs to finish, and
      investigate any VM disk that points into the cache folder.</p>
  </Cmd>

  <Cmd badge="action" title="Clear Snapshots Cache older than 2026-09-30" valid={vc}
    cmd={`Get-ChildItem -Path "C:\\ProgramData\\Microsoft\\Windows\\Hyper-V\\Snapshots Cache\\*" | Where-Object { $_.LastWriteTime -lt (Get-Date "2026-09-30") } | Remove-Item -Recurse -Force`}
    note="Run once on SKY-H1 and once on SKY-H2. Only entries last written before 2026-09-30 are removed; newer entries and the folder itself are left in place. Re-run the size check afterwards to confirm OlderSizeGB dropped.">
    <p>Clears cache entries last written before <strong>2026-09-30</strong> on each node. Run on
      {' '}<code>{s.node1}</code>, then on <code>{s.node2}</code>.</p>
  </Cmd>

  <InfoBox type="danger">
    <strong>Do NOT manually delete VM disk files from <code>C:\ProgramData\Microsoft\Windows\Hyper-V</code>.</strong>
    {' '}Hyper-V checkpoints use AVHDX differencing disks; deleting a <code>.vhdx</code>, <code>.avhdx</code> or
    <code>.vmcx</code> can corrupt a VM's virtual disk chain. Use supported Hyper-V or Veeam operations only.
    {' '}The <code>Snapshots Cache</code> subfolder is the one exception, and only through the guarded step above —
    never by hand.
    {' '}<a href="https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/checkpoints" target="_blank" rel="noopener">[MS Learn: Checkpoints]</a>
  </InfoBox>

  <Cmd badge="readonly" title="VM configuration versions"
    cmd={`Get-VM | Format-Table Name, Version\n# All should show 8.0 (Server 2016 generation)`}>
    <p>Record versions. After upgrade, <strong>do NOT</strong> run <code>Update-VMVersion</code>.
      Preserving version 8.0 maintains host portability while rollback is possible.</p>
  </Cmd>

  <Cmd badge="readonly" title="Network profiles, cluster networks & CSVs" valid={vc}
    cmd={`# Network profiles — note which interfaces are Public/Private\nGet-NetConnectionProfile |\n    Format-Table InterfaceAlias, NetworkCategory, IPv4Connectivity\n\n# Cluster networks\nGet-ClusterNetwork -Cluster ${pq(s.cluster)} |\n    Format-Table Name, State, Role\n\n# Cluster Shared Volumes\nGet-ClusterSharedVolume -Cluster ${pq(s.cluster)} |\n    Format-Table Name, State, OwnerNode`}>
    <p>Review which NICs serve iSCSI/sync, live migration, and management.
      Note CSV ownership for capacity planning.</p>
  </Cmd>

  <Cmd badge="envdep" title="Veeam status"
    cmd={`# Discover Veeam services\nGet-Service | Where-Object {\n    $_.Name -match 'Veeam'\n} | Format-Table Status, Name, DisplayName`}>
    <p>Verify that a <strong>recent, restorable</strong> Veeam backup of all VMs exists.
      Confirm your Veeam Backup & Replication version supports Windows Server 2019 hosts (VBR 9.5 Update 4+ or later).
      {' '}<a href="https://helpcenter.veeam.com/docs/vbr/userguide/platform_support_hv.html" target="_blank" rel="noopener">[Veeam: Supported platforms]</a></p>
  </Cmd>

  <Cmd badge="action" title="Backup: cluster configuration" valid={vp && vc}
    cmd={`$bp = ${pq(s.backupPath)}\nGet-ClusterResource -Cluster ${pq(s.cluster)} |\n    Export-Csv -Path (Join-Path $bp 'cluster-resources.csv') -NoTypeInformation\nGet-ClusterNetwork -Cluster ${pq(s.cluster)} |\n    Export-Csv -Path (Join-Path $bp 'cluster-networks.csv') -NoTypeInformation\nGet-ClusterGroup -Cluster ${pq(s.cluster)} |\n    Export-Csv -Path (Join-Path $bp 'cluster-groups.csv') -NoTypeInformation`}>
    <p>Export cluster resource, network, and group configuration to CSV.</p>
  </Cmd>

  <Cmd badge="action" title="Backup: StarWind configuration" valid={vp}
    cmd={`$bp = ${pq(s.backupPath)}\n# Back up StarWind.cfg — verify actual installation path\nCopy-Item -Path 'C:\Program Files\StarWind Software\StarWind\StarWind.cfg' \`\n    -Destination (Join-Path $bp 'StarWind.cfg.bak')\n\n# Back up device header files\nCopy-Item -Path 'C:\Program Files\StarWind Software\StarWind\headers' \`\n    -Destination (Join-Path $bp 'starwind-headers') -Recurse`}
    note="Verify actual installation paths on your nodes. Back up on BOTH nodes.">
    <p>StarWind recommends backing up <code>StarWind.cfg</code> and device header files before maintenance.
      {' '}<a href="https://knowledgebase.starwindsoftware.com/maintenance/how-to-restartshutdown-servers-with-starwind-vsan-installed/" target="_blank" rel="noopener">[StarWind KB]</a></p>
  </Cmd>

  <Cmd badge="action" title="Backup: network configuration" valid={vp && v1 && v2}
    cmd={`$bp = ${pq(s.backupPath)}\n# Run on each node respectively\nipconfig /all > (Join-Path $bp ('ipconfig_' + ${pq(s.node1)} + '.txt'))\nipconfig /all > (Join-Path $bp ('ipconfig_' + ${pq(s.node2)} + '.txt'))\nGet-NetIPConfiguration | Format-List > (Join-Path $bp ('netip_' + ${pq(s.node1)} + '.txt'))`}>
    <p>Record full IP configuration for reference after the OS upgrade.</p>
  </Cmd>

  <InfoBox type="warning">
    <strong>Backup path:</strong> If <code>{s.backupPath}</code> is on a StarWind-replicated volume or a disk that will be affected by the upgrade,
    choose a path that survives independently (e.g., a network share, USB drive, or non-StarWind local disk).
  </InfoBox>

  <InfoBox type="warning">
    <strong>Surviving-node capacity:</strong> While one node is offline, the remaining node must host <em>all</em> VMs,
    cluster roles, and StarWind I/O. Confirm it has sufficient CPU, RAM, network bandwidth, and storage performance.
  </InfoBox>

  <Cmd badge="readonly" title="Verify StarWind & Veeam version compatibility"
    cmd={`# StarWind version — compare with StarWind's Server 2019 support matrix\nGet-ItemProperty 'HKLM:\SOFTWARE\StarWind Software\StarWind' -ErrorAction SilentlyContinue |\n    Select-Object Version, Build\n\n# Check if the installed StarWind build is the same on both nodes\n# Both nodes MUST run the same StarWind version and build`}>
    <p>All HA nodes must run the <strong>same</strong> StarWind version.
      Verify the installed build supports Windows Server 2019 before proceeding.
      {' '}<a href="https://www.starwindsoftware.com/certifications" target="_blank" rel="noopener">[StarWind certifications]</a></p>
  </Cmd>

  <Gate id="p0" label="All pre-flight checks passed. Backups verified restorable. Surviving node has capacity. StarWind and Veeam versions confirmed compatible. Snapshots Cache measured on both nodes and cleared of entries older than 2026-09-30."
    checked={!!cl['p0']} onChange={() => toggleCl('p0')} />
</Phase>

{/* ════ PHASE 1 ════ */}
<Phase id="phase-1" num="1" title={`Drain ${s.node2} (First Node)`}>
  <p className="text-muted-foreground mb-6 leading-relaxed">
    Drain all workloads from <strong>{s.node2}</strong>, stop StarWind, then evict it from the cluster.
    The guide starts with {s.node2} by convention; either node may go first.
  </p>

  <InfoBox type="info">
    <strong>Veeam jobs:</strong> Disable or suspend all Veeam backup and replication jobs that target VMs on this cluster
    for the duration of this maintenance window. Re-enable only after the node is healthy and synchronised.
    {' '}<a href="https://helpcenter.veeam.com/docs/vbr/userguide/backup_job_limitations_hv.html" target="_blank" rel="noopener">[Veeam: Job limitations]</a>
  </InfoBox>

  <Cmd badge="action" title={`Drain ${s.node2}`} valid={v2}
    cmd={`Suspend-ClusterNode -Name ${pq(s.node2)} -Drain -Wait`}>
    <p>Gracefully migrates all clustered roles and VMs to the partner node. <code>-Wait</code> blocks until drain completes.
      {' '}<a href="https://learn.microsoft.com/en-us/powershell/module/failoverclusters/suspend-clusternode" target="_blank" rel="noopener">[MS Learn]</a></p>
  </Cmd>

  <Cmd badge="readonly" title="Verify no roles remain" valid={v2}
    cmd={`# Should return nothing\nGet-ClusterGroup | Where-Object { $_.OwnerNode -eq ${pq(s.node2)} }`}>
    <p>Confirm all roles and VMs have moved. If any remain, investigate before continuing.</p>
  </Cmd>

  <Cmd badge="conditional" title="Move core cluster resources (if on this node)" valid={vc && v1}
    cmd={`# Only needed if Cluster Group is owned by the node being drained\nMove-ClusterGroup -Cluster ${pq(s.cluster)} -Name 'Cluster Group' -Node ${pq(s.node1)}`}>
    <p>Move cluster IP, Name, and Witness resources to the surviving node.
      Only required if <code>Get-ClusterGroup 'Cluster Group'</code> shows this node as owner.</p>
  </Cmd>

  <Cmd badge="readonly" title="Verify StarWind sync state"
    cmd={`# All HA devices must show Synchronized before stopping the service\n# Check in StarWind Management Console or via StarWind PowerShell\nGet-Service | Where-Object { $_.Name -match 'StarWind' } |\n    Format-Table Status, Name`}>
    <p>Confirm all devices are <strong>Synchronized</strong>. Do not stop the service if any device is still synchronising.
      {' '}<a href="https://knowledgebase.starwindsoftware.com/maintenance/updating-starwind-vsan-windows-application-on-a-2-node-hyper-v-cluster-using-sccm/" target="_blank" rel="noopener">[StarWind KB: Updating VSAN]</a></p>
  </Cmd>

  <Cmd badge="action" title={`Stop StarWind service on ${s.node2}`}
    cmd={`# Use the actual service name discovered in Phase 0\n# Example (verify name): Stop-Service -Name 'StarWindService'\nGet-Service | Where-Object { $_.Name -match 'StarWind' } |\n    Stop-Service -Verbose`}>
    <p>Stop StarWind cleanly on the node entering maintenance. The partner node continues to serve storage.
      {' '}<a href="https://knowledgebase.starwindsoftware.com/maintenance/how-to-restartshutdown-servers-with-starwind-vsan-installed/" target="_blank" rel="noopener">[StarWind KB: Shutdown]</a></p>
  </Cmd>

  <Cmd badge="action" title={`Evict ${s.node2} from cluster`} valid={vc && v2}
    cmd={`Remove-ClusterNode -Cluster ${pq(s.cluster)} -Name ${pq(s.node2)}`}
    note="The cluster is now a single-node cluster. The surviving node must maintain quorum via the witness.">
    <p>Evicts the node. For an in-place OS upgrade, Microsoft allows upgrading without eviction, but eviction + re-add
      is the documented StarWind rolling-upgrade path. Confirm with your change policy.
      {' '}<a href="https://learn.microsoft.com/en-us/powershell/module/failoverclusters/remove-clusternode" target="_blank" rel="noopener">[MS Learn]</a></p>
  </Cmd>

  <InfoBox type="warning">
    <strong>Risk window:</strong> The cluster is now a single-node cluster. If the surviving node or witness fails, the cluster goes down.
    Minimise time in this state.
  </InfoBox>

  <Gate id="p1" label={`${s.node2} evicted. Single-node cluster verified operational with witness online.`}
    checked={!!cl['p1']} onChange={() => toggleCl('p1')} />
</Phase>

{/* ════ PHASE 2 ════ */}
<Phase id="phase-2" num="2" title={`Upgrade ${s.node2} & Rejoin`}>
  <p className="text-muted-foreground mb-6 leading-relaxed">
    Perform the in-place Windows Server 2019 upgrade on <strong>{s.node2}</strong>, restore services, and rejoin the cluster.
  </p>

  <InfoBox type="info">
    <strong>In-place upgrade:</strong> Boot from the Server 2019 ISO, select "Upgrade", and keep files and apps.
    Microsoft supports this path for cluster nodes.
    {' '}<a href="https://learn.microsoft.com/en-us/windows-server/failover-clustering/cluster-operating-system-rolling-upgrade" target="_blank" rel="noopener">[MS Learn: Rolling Upgrade]</a>
  </InfoBox>

  <Cmd badge="readonly" title="Verify OS version after upgrade"
    cmd={`[System.Environment]::OSVersion\n(Get-CimInstance Win32_OperatingSystem).Caption`}>
    <p>Confirm Windows Server 2019 is running.</p>
  </Cmd>

  <Cmd badge="envdep" title="Fix sync/iSCSI network profile (if needed)" valid={va}
    cmd={`# Only if the sync/iSCSI interface is classified as Public after upgrade\n# Verify interface identity and security policy first\nGet-NetConnectionProfile | Format-Table InterfaceAlias, NetworkCategory\n\n# If needed:\nSet-NetConnectionProfile -InterfaceAlias ${pq(s.syncAlias)} \`\n    -NetworkCategory Private`}>
    <p>After an OS upgrade, directly-connected interfaces may revert to Public, which applies restrictive firewall rules.
      Only change to Private if your environment requires it for StarWind sync/heartbeat connectivity.
      {' '}<a href="https://forums.starwindsoftware.com/viewtopic.php?t=5465" target="_blank" rel="noopener">[StarWind forum]</a></p>
  </Cmd>

  <Cmd badge="action" title="Start StarWind service and wait for synchronisation"
    cmd={`# Start the StarWind service (use actual discovered name)\nGet-Service | Where-Object { $_.Name -match 'StarWind' } |\n    Start-Service -Verbose\n\n# Monitor sync state in StarWind Management Console\n# Wait until ALL HA devices show Synchronized\n# Fast sync may apply if the service was stopped cleanly;\n# full sync will occur after unexpected termination`}>
    <p>Do <strong>not</strong> proceed until all devices report <strong>Synchronized</strong>.
      {' '}<a href="https://www.starwindsoftware.com/resource-library/starwind-high-availability-best-practices/" target="_blank" rel="noopener">[StarWind HA best practices]</a></p>
  </Cmd>

  <Cmd badge="conditional" title="Clear stale cluster config (only if Add-ClusterNode fails)" valid={v2}
    cmd={`# Run ON ${s.node2} itself, ONLY if Add-ClusterNode\n# fails because residual cluster config remains.\n# Verify node is NOT a cluster member first:\n# Get-ClusterNode (from the surviving node) should NOT list it.\nClear-ClusterNode -Name ${pq(s.node2)} -Force`}
    note="This is a cleanup command, not a standard step. Use only if stale config blocks re-join.">
    <p><code>Clear-ClusterNode</code> removes residual local cluster configuration.
      Do not run by default — only if <code>Add-ClusterNode</code> fails with a stale-config error.
      {' '}<a href="https://learn.microsoft.com/en-us/powershell/module/failoverclusters/clear-clusternode" target="_blank" rel="noopener">[MS Learn]</a></p>
  </Cmd>

  <Cmd badge="action" title={`Add ${s.node2} back to cluster`} valid={vc && v2}
    cmd={`Add-ClusterNode -Cluster ${pq(s.cluster)} -Name ${pq(s.node2)}`}>
    <p>Re-adds the upgraded node. The cluster is now in mixed-OS mode (2016 + 2019).
      Manage from the <strong>newer (2019) node</strong> during mixed mode.
      {' '}<a href="https://learn.microsoft.com/en-us/windows-server/failover-clustering/cluster-operating-system-rolling-upgrade" target="_blank" rel="noopener">[MS Learn]</a></p>
  </Cmd>

  <Cmd badge="action" title="Cluster validation" valid={vc}
    cmd={`# List available tests\nTest-Cluster -Cluster ${pq(s.cluster)} -List\n\n# Run validation — see note on storage tests below\nTest-Cluster -Cluster ${pq(s.cluster)}`}>
    <p>Microsoft requires passing validation for supported configurations.
      <strong> Storage tests may take disks offline</strong> — if production CSVs are in use, consult StarWind's
      guidance on which tests to include/exclude. StarWind recommends keeping at least one empty LUN for validation.
      {' '}<a href="https://learn.microsoft.com/en-us/troubleshoot/windows-server/high-availability/validate-hardware-failover-cluster" target="_blank" rel="noopener">[MS Learn: Validation]</a>
      {' '}<a href="https://www.starwindsoftware.com/resource-library/creating-a-windows-server-2012-r2-failover-cluster-using-starwind-virtual-san/" target="_blank" rel="noopener">[StarWind: Validation]</a></p>
  </Cmd>

  <Cmd badge="readonly" title="Post-rejoin health check" valid={vc}
    cmd={`Get-ClusterNode -Cluster ${pq(s.cluster)}\nGet-ClusterQuorum -Cluster ${pq(s.cluster)}\nGet-ClusterSharedVolume -Cluster ${pq(s.cluster)}`}>
    <p>Both nodes should show <strong>Up</strong>. Quorum should be healthy. All CSVs online.</p>
  </Cmd>

  <Gate id="p2" label={`${s.node2} upgraded to Server 2019, rejoined, validated. StarWind fully synchronised. Mixed-OS cluster healthy.`}
    checked={!!cl['p2']} onChange={() => toggleCl('p2')} />
</Phase>

{/* ════ PHASE 3 ════ */}
<Phase id="phase-3" num="3" title={`Drain ${s.node1} (Second Node)`}>
  <p className="text-muted-foreground mb-6 leading-relaxed">
    Now drain <strong>{s.node1}</strong>. Because the cluster is in mixed-OS mode (2016 + 2019),
    live migration between nodes is supported — but read the note on processor compatibility below.
  </p>

  <InfoBox type="info">
    <strong>Live migration in mixed mode:</strong> Windows supports live migration between Server 2016 and 2019 nodes
    during a rolling upgrade. If live migration fails due to CPU generation differences, see the
    processor compatibility step below.
    {' '}<a href="https://learn.microsoft.com/en-us/windows-server/failover-clustering/cluster-operating-system-rolling-upgrade" target="_blank" rel="noopener">[MS Learn]</a>
  </InfoBox>

  <Cmd badge="envdep" title="Enable processor compatibility (only if CPU models differ)" valid={v1}
    cmd={`# ONLY needed if live migration fails due to different CPU generations.\n# Requires VM shutdown. Masks newer CPU instructions.\n# Check current setting:\nGet-VM -ComputerName ${pq(s.node1)} | Get-VMProcessor |\n    Select-Object VMName, CompatibilityForMigrationEnabled\n\n# To enable (VM must be off):\n# Stop-VM -Name '<VMName>'\n# Set-VMProcessor -VMName '<VMName>' -CompatibilityForMigrationEnabled $true\n# Start-VM -Name '<VMName>'`}>
    <p>Processor compatibility mode is <strong>not mandatory</strong> — only use it if live migration fails
      because the CPU feature sets differ between nodes. It requires the VM to be shut down and may
      affect performance-sensitive workloads (hides newer processor instructions).
      {' '}<a href="https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/processor-compatibility-mode" target="_blank" rel="noopener">[MS Learn: Processor compatibility]</a></p>
  </Cmd>

  <Cmd badge="action" title={`Drain ${s.node1}`} valid={v1}
    cmd={`Suspend-ClusterNode -Name ${pq(s.node1)} -Drain -Wait`}>
    <p>Live-migrates all roles to {s.node2}. If live migration fails for a VM, shut it down,
      move offline, then start on the destination.</p>
  </Cmd>

  <Cmd badge="readonly" title="Verify no roles remain" valid={v1}
    cmd={`Get-ClusterGroup | Where-Object { $_.OwnerNode -eq ${pq(s.node1)} }`}>
    <p>Should return nothing.</p>
  </Cmd>

  <Cmd badge="conditional" title="Move core cluster resources (if on this node)" valid={vc && v2}
    cmd={`Move-ClusterGroup -Cluster ${pq(s.cluster)} -Name 'Cluster Group' -Node ${pq(s.node2)}`}>
    <p>Only if the Cluster Group is owned by {s.node1}.</p>
  </Cmd>

  <Cmd badge="action" title={`Stop StarWind & evict ${s.node1}`} valid={vc && v1}
    cmd={`# Verify StarWind sync state first\nGet-Service | Where-Object { $_.Name -match 'StarWind' } |\n    Format-Table Status, Name\n\n# Stop StarWind\nGet-Service | Where-Object { $_.Name -match 'StarWind' } |\n    Stop-Service -Verbose\n\n# Evict\nRemove-ClusterNode -Cluster ${pq(s.cluster)} -Name ${pq(s.node1)}`}>
    <p>Same procedure as Phase 1. The cluster is again a single-node cluster on {s.node2}.</p>
  </Cmd>

  <Cmd badge="action" title={`Backup ${s.node1} configuration`} valid={vp && v1}
    cmd={`$bp = ${pq(s.backupPath)}\nipconfig /all > (Join-Path $bp ('ipconfig_' + ${pq(s.node1)} + '_pre-upgrade.txt'))\nCopy-Item -Path 'C:\Program Files\StarWind Software\StarWind\StarWind.cfg' \`\n    -Destination (Join-Path $bp ('StarWind_' + ${pq(s.node1)} + '.cfg.bak'))\nCopy-Item -Path 'C:\Program Files\StarWind Software\StarWind\headers' \`\n    -Destination (Join-Path $bp ('starwind-headers-' + ${pq(s.node1)})) -Recurse`}>
    <p>Symmetric backup of {s.node1}'s configuration before its upgrade.</p>
  </Cmd>

  <Gate id="p3" label={`${s.node1} evicted. ${s.node2} running all workloads. Witness online.`}
    checked={!!cl['p3']} onChange={() => toggleCl('p3')} />
</Phase>

{/* ════ PHASE 4 ════ */}
<Phase id="phase-4" num="4" title={`Upgrade ${s.node1} & Rejoin`}>
  <p className="text-muted-foreground mb-6 leading-relaxed">
    Upgrade <strong>{s.node1}</strong> to Server 2019 and rejoin. Identical procedure to Phase 2.
  </p>

  <Cmd badge="readonly" title="After upgrade: verify OS" 
    cmd={`[System.Environment]::OSVersion\n(Get-CimInstance Win32_OperatingSystem).Caption`}>
    <p>Confirm Windows Server 2019.</p>
  </Cmd>

  <Cmd badge="envdep" title="Fix sync/iSCSI network profile (if needed)" valid={va}
    cmd={`Get-NetConnectionProfile | Format-Table InterfaceAlias, NetworkCategory\n\n# If needed:\nSet-NetConnectionProfile -InterfaceAlias ${pq(s.syncAlias)} \`\n    -NetworkCategory Private`}>
    <p>Same check as Phase 2. Only change if required for StarWind connectivity.</p>
  </Cmd>

  <Cmd badge="action" title="Start StarWind & wait for sync"
    cmd={`Get-Service | Where-Object { $_.Name -match 'StarWind' } |\n    Start-Service -Verbose\n\n# Wait for ALL devices to reach Synchronized`} />

  <Cmd badge="conditional" title="Clear stale cluster config (only if needed)" valid={v1}
    cmd={`# ONLY if Add-ClusterNode fails with stale config error\nClear-ClusterNode -Name ${pq(s.node1)} -Force`}
    note="Same condition as Phase 2: use only if re-join fails." />

  <Cmd badge="action" title={`Add ${s.node1} back to cluster`} valid={vc && v1}
    cmd={`Add-ClusterNode -Cluster ${pq(s.cluster)} -Name ${pq(s.node1)}`}>
    <p>Both nodes now run Server 2019. The cluster is no longer in mixed-OS mode.</p>
  </Cmd>

  <Cmd badge="action" title="Cluster validation" valid={vc}
    cmd={`Test-Cluster -Cluster ${pq(s.cluster)}`}>
    <p>Same guidance as Phase 2 regarding storage tests.</p>
  </Cmd>

  <Cmd badge="readonly" title="Post-rejoin health check" valid={vc}
    cmd={`Get-ClusterNode -Cluster ${pq(s.cluster)}\nGet-ClusterQuorum -Cluster ${pq(s.cluster)}\nGet-ClusterSharedVolume -Cluster ${pq(s.cluster)}\n\n# Both nodes should show Up`} />

  <Gate id="p4" label={`Both nodes on Server 2019, cluster healthy, StarWind fully synchronised.`}
    checked={!!cl['p4']} onChange={() => toggleCl('p4')} />
</Phase>

{/* ════ PHASE 5 ════ */}
<Phase id="phase-5" num="5" title="Finalize">
  <p className="text-muted-foreground mb-6 leading-relaxed">
    With both nodes upgraded and healthy, finalise the cluster functional level.
    <strong> This step is irreversible.</strong>
  </p>

  <Cmd badge="readonly" title="Verify both nodes Up" valid={vc}
    cmd={`Get-ClusterNode -Cluster ${pq(s.cluster)}`}>
    <p>All nodes must be <strong>Up</strong>.</p>
  </Cmd>

  <Cmd badge="readonly" title="Check current functional level" valid={vc}
    cmd={`Get-Cluster -Name ${pq(s.cluster)} | Select-Object ClusterFunctionalLevel\n# Should still be 8 (Server 2016 level)`}>
    <p>Until <code>Update-ClusterFunctionalLevel</code> is run, the cluster operates at level 8.
      Rollback (re-adding a 2016 node) is still possible.
      {' '}<a href="https://learn.microsoft.com/en-us/powershell/module/failoverclusters/update-clusterfunctionallevel" target="_blank" rel="noopener">[MS Learn]</a></p>
  </Cmd>

  <InfoBox type="danger">
    <strong>IRREVERSIBLE.</strong> After <code>Update-ClusterFunctionalLevel</code>, you cannot add Windows Server 2016 nodes
    back to this cluster. Confirm you are ready to commit. Test a restore from Veeam backup first if not already done.
  </InfoBox>

  <Gate id="p5-commit" label="Confirmed: rollback is no longer needed. Ready to commit to Server 2019 functional level."
    checked={!!cl['p5-commit']} onChange={() => toggleCl('p5-commit')} />

  {cl['p5-commit'] ? (
    <Cmd badge="action" title="Update cluster functional level (irreversible)" valid={vc}
      cmd={`# Preview (non-destructive)\nUpdate-ClusterFunctionalLevel -Cluster ${pq(s.cluster)} -WhatIf\n\n# Commit (IRREVERSIBLE)\nUpdate-ClusterFunctionalLevel -Cluster ${pq(s.cluster)}`}>
      <p>Raises the cluster to Server 2019 functional level. Run <code>-WhatIf</code> first to preview.
        Does <strong>not</strong> change VM configuration versions.
        {' '}<a href="https://learn.microsoft.com/en-us/powershell/module/failoverclusters/update-clusterfunctionallevel" target="_blank" rel="noopener">[MS Learn]</a></p>
    </Cmd>
  ) : (
    <InfoBox type="warning">
      Check the gate above to reveal the <code>Update-ClusterFunctionalLevel</code> command.
    </InfoBox>
  )}

  <Cmd badge="readonly" title="Verify VM configuration versions" valid={true}
    cmd={`Get-VM | Format-Table Name, Version\n# All should still show 8.0`}>
    <p><code>Update-ClusterFunctionalLevel</code> does <strong>not</strong> change VM config versions.
      Verify they remain at 8.0.</p>
  </Cmd>

  <Cmd badge="donotrun" title="Do NOT run Update-VMVersion"
    cmd={`# ⛔ DO NOT RUN — reference only\n# Update-VMVersion -VM (Get-VM)\n#\n# This irreversibly upgrades VM configuration versions,\n# which may break Veeam replication compatibility and\n# prevents moving VMs back to 2016 hosts.\n# Verify with your Veeam version before ever considering this.`}>
    <p>Preserving VM config version 8.0 maintains host portability. Do <strong>not</strong> assume
      keeping 8.0 guarantees Veeam compatibility — verify with your specific Veeam version and replication targets.
      {' '}<a href="https://helpcenter.veeam.com/docs/vbr/userguide/replica_limitations_hv.html" target="_blank" rel="noopener">[Veeam: Replica limitations]</a></p>
  </Cmd>

  <Cmd badge="envdep" title="Remove processor compatibility (if enabled in Phase 3)"
    cmd={`# Only if you enabled compatibility mode earlier.\n# Each VM must be shut down first.\n# Get-VM | Get-VMProcessor | Where-Object CompatibilityForMigrationEnabled |\n#     Select-Object VMName\n# Stop-VM -Name '<VMName>'\n# Set-VMProcessor -VMName '<VMName>' -CompatibilityForMigrationEnabled $false\n# Start-VM -Name '<VMName>'`}>
    <p>Now that both nodes run the same OS, CPU compatibility masking is no longer needed (unless CPU hardware differs).
      Requires VM shutdown.</p>
  </Cmd>

  <Cmd badge="action" title="Balance VMs across nodes"
    cmd={`# Review current distribution\nGet-ClusterGroup | Where-Object { $_.GroupType -eq 'VirtualMachine' } |\n    Format-Table Name, OwnerNode, State\n\n# Move individual VMs as needed:\n# Move-ClusterVirtualMachineRole -Name '<VMName>' -Node ${pq(s.node1)}`} valid={v1}>
    <p>Distribute VMs across both nodes for optimal resource utilisation.
      Re-enable Veeam backup and replication jobs. Monitor the first backup cycle.</p>
  </Cmd>

  <Gate id="p5" label="Upgrade complete. Functional level updated. VMs balanced. Veeam jobs re-enabled and verified."
    checked={!!cl['p5']} onChange={() => toggleCl('p5')} />
</Phase>

{/* ════ ROLLBACK ════ */}
<Phase id="rollback" num="R" title="Rollback Boundaries">
  <div className="space-y-4 text-sm leading-relaxed text-muted-foreground [&_strong]:text-foreground">
    <div className="bg-card rounded-lg border border-border p-4">
      <h4 className="font-semibold text-foreground mb-2">Before <code>Update-ClusterFunctionalLevel</code></h4>
      <ul className="list-disc list-inside space-y-1">
        <li>You can evict the upgraded node and re-add a Windows Server 2016 node.</li>
        <li>The cluster functional level remains at 8 and new 2019 features are unavailable.</li>
        <li>Microsoft recommends completing the upgrade within four weeks.</li>
      </ul>
    </div>
    <div className="bg-card rounded-lg border border-border p-4">
      <h4 className="font-semibold text-foreground mb-2">After <code>Update-ClusterFunctionalLevel</code></h4>
      <ul className="list-disc list-inside space-y-1">
        <li><strong>Irreversible.</strong> Windows Server 2016 nodes can no longer join.</li>
        <li>VM configuration versions remain at 8.0 unless explicitly upgraded.</li>
        <li>Processor compatibility removal requires VM shutdown.</li>
      </ul>
    </div>
    <div className="bg-card rounded-lg border border-border p-4">
      <h4 className="font-semibold text-foreground mb-2">Zero-downtime caveat</h4>
      <p>Live migration may cause brief interruptions. When a node is evicted, the cluster is
        a single point of failure. There is <strong>no guarantee</strong> of zero downtime.</p>
    </div>
  </div>
</Phase>

{/* ════ WHAT CHANGED ════ */}
<Phase id="changes" num="Δ" title="What Changed from the Draft and Why">
  <div className="space-y-3 text-sm leading-relaxed text-muted-foreground [&_strong]:text-foreground [&_code]:text-foreground [&_code]:bg-muted [&_code]:px-1 [&_code]:rounded">
    <ol className="list-decimal list-inside space-y-3">
      <li><strong>Snapshots Cache deletion reinstated, date-bounded and guarded.</strong> The draft ran an unbounded
        <code>Remove-Item -Recurse -Force</code> over <code>C:\ProgramData\Microsoft\Windows\Hyper-V\Snapshots Cache</code>.
        Pre-flight now measures the folder on both nodes, requires three zero-count pre-checks (no checkpoints, no storage
        jobs, no VM disk referencing the folder), then clears only entries last written before <strong>2026-09-30</strong>.
        Newer entries and the folder itself are preserved.</li>
      <li><strong><code>Clear-ClusterNode -Force</code> made conditional.</strong> The draft used it as a default step.
        It removes residual cluster config and is only needed if <code>Add-ClusterNode</code> fails due to stale state.
        Now presented as a conditional step with explicit pre-check.</li>
      <li><strong>Processor compatibility made environment-dependent.</strong> The draft mandated shutting down VMs and enabling
        CPU compatibility for Phase 3. Live migration between 2016 and 2019 is supported in mixed mode;
        compatibility mode is only needed if CPU generations differ between nodes. Now optional with explanation.</li>
      <li><strong>"Uncheck storage" removed from cluster validation.</strong> The draft blanket-excluded storage tests.
        Microsoft requires full validation for support; storage tests may disrupt production CSVs.
        Now presents the trade-off with StarWind's empty-LUN recommendation and links to vendor guidance.</li>
      <li><strong>Domain Admin removed as default requirement.</strong> The draft called for Domain Admin for <code>Clear-ClusterNode</code>.
        Cluster operations typically require cluster admin + local admin; AD permissions can be scoped to the CNO/VCO.
        Now describes three separate permission scopes with references.</li>
      <li><strong>Mixed-OS RPC claim corrected.</strong> The draft asserted that RPC blocks are avoided only when both
        nodes are on 2019. Microsoft's actual guidance: manage the cluster from the <strong>newer-OS node</strong> during mixed mode;
        older tools may not correctly manage newer nodes.</li>
      <li><strong>Backup path flagged as environment-dependent.</strong> <code>S:\</code> may be a StarWind-replicated volume;
        backing up to a volume affected by the upgrade defeats the purpose. Now warns the operator to verify.</li>
      <li><strong>StarWind service names not hardcoded.</strong> The draft assumed specific service names.
        Now uses <code>Get-Service</code> discovery pattern, as actual names vary by installation.</li>
      <li><strong>VM config version 8.0 not presented as a Veeam guarantee.</strong> The draft stated keeping 8.0 ensures
        Veeam compatibility. Veeam's replication rules also depend on target host version and config version matching.
        Now instructs operator to verify with their specific Veeam version.</li>
      <li><strong><code>Update-VMVersion</code> blocked with explanation.</strong> Now appears only in a "Do NOT run" block
        with no copy button, with explanation of why and what to verify before ever considering it.</li>
      <li><strong>Eviction clarified.</strong> Microsoft allows both in-place upgrade without eviction and eviction + re-add.
        StarWind's rolling-upgrade documentation describes eviction. Now presents both options and defers to change policy.</li>
      <li><strong><code>Update-ClusterFunctionalLevel</code> gated.</strong> Now behind a mandatory checkbox with <code>-WhatIf</code>
        preview step. The command only appears after the operator confirms they are ready to commit.</li>
    </ol>
  </div>
</Phase>

{/* ════ SOURCES ════ */}
<Phase id="sources" num="S" title="Sources">
  <div className="text-sm leading-relaxed space-y-2 [&_a]:text-primary [&_a]:underline">
    <h4 className="font-semibold text-foreground mb-3">Microsoft</h4>
    <ul className="list-disc list-inside space-y-1 text-muted-foreground mb-4">
      <li><a href="https://learn.microsoft.com/en-us/windows-server/failover-clustering/cluster-operating-system-rolling-upgrade" target="_blank" rel="noopener">Cluster OS Rolling Upgrade</a></li>
      <li><a href="https://learn.microsoft.com/en-us/powershell/module/failoverclusters/update-clusterfunctionallevel" target="_blank" rel="noopener">Update-ClusterFunctionalLevel</a></li>
      <li><a href="https://learn.microsoft.com/en-us/windows-server/failover-clustering/what-is-quorum-witness" target="_blank" rel="noopener">Configure and manage quorum</a></li>
      <li><a href="https://learn.microsoft.com/en-us/powershell/module/failoverclusters/suspend-clusternode" target="_blank" rel="noopener">Suspend-ClusterNode</a></li>
      <li><a href="https://learn.microsoft.com/en-us/powershell/module/failoverclusters/remove-clusternode" target="_blank" rel="noopener">Remove-ClusterNode</a></li>
      <li><a href="https://learn.microsoft.com/en-us/powershell/module/failoverclusters/clear-clusternode" target="_blank" rel="noopener">Clear-ClusterNode</a></li>
      <li><a href="https://learn.microsoft.com/en-us/powershell/module/failoverclusters/test-cluster" target="_blank" rel="noopener">Test-Cluster</a></li>
      <li><a href="https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/checkpoints" target="_blank" rel="noopener">Hyper-V Checkpoints</a></li>
      <li><a href="https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/processor-compatibility-mode" target="_blank" rel="noopener">Processor compatibility mode</a></li>
      <li><a href="https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/deploy/upgrade-virtual-machine-version-in-hyper-v-on-windows-or-windows-server" target="_blank" rel="noopener">Upgrade VM configuration version</a></li>
      <li><a href="https://learn.microsoft.com/en-us/windows-server/failover-clustering/failover-cluster-accounts-overview" target="_blank" rel="noopener">Cluster accounts overview (CNO/VCO)</a></li>
      <li><a href="https://learn.microsoft.com/en-us/troubleshoot/windows-server/high-availability/validate-hardware-failover-cluster" target="_blank" rel="noopener">Validate a failover cluster</a></li>
    </ul>
    <h4 className="font-semibold text-foreground mb-3">StarWind</h4>
    <ul className="list-disc list-inside space-y-1 text-muted-foreground mb-4">
      <li><a href="https://www.starwindsoftware.com/best-practices/starwind-virtual-san-best-practices/" target="_blank" rel="noopener">StarWind VSAN best practices</a></li>
      <li><a href="https://www.starwindsoftware.com/blog/cluster-rolling-upgrade-from-windows-server-2012-r2-to-windows-server-2016/" target="_blank" rel="noopener">StarWind: Cluster rolling upgrade</a></li>
      <li><a href="https://knowledgebase.starwindsoftware.com/maintenance/updating-starwind-vsan-windows-application-on-a-2-node-hyper-v-cluster-using-sccm/" target="_blank" rel="noopener">Updating StarWind VSAN on a 2-node cluster</a></li>
      <li><a href="https://knowledgebase.starwindsoftware.com/maintenance/how-to-restartshutdown-servers-with-starwind-vsan-installed/" target="_blank" rel="noopener">Restart/shutdown servers with StarWind</a></li>
      <li><a href="https://www.starwindsoftware.com/resource-library/starwind-high-availability-best-practices/" target="_blank" rel="noopener">StarWind HA best practices</a></li>
      <li><a href="https://www.starwindsoftware.com/certifications" target="_blank" rel="noopener">StarWind certifications / support matrix</a></li>
    </ul>
    <h4 className="font-semibold text-foreground mb-3">Veeam</h4>
    <ul className="list-disc list-inside space-y-1 text-muted-foreground">
      <li><a href="https://helpcenter.veeam.com/docs/vbr/userguide/platform_support_hv.html" target="_blank" rel="noopener">Supported Hyper-V platforms</a></li>
      <li><a href="https://helpcenter.veeam.com/docs/vbr/userguide/system_requirements_hv.html" target="_blank" rel="noopener">Hyper-V system requirements</a></li>
      <li><a href="https://helpcenter.veeam.com/docs/vbr/userguide/replica_limitations_hv.html" target="_blank" rel="noopener">Replication limitations</a></li>
      <li><a href="https://helpcenter.veeam.com/docs/vbr/userguide/changed_block_tracking_hv.html" target="_blank" rel="noopener">Changed block tracking (RCT)</a></li>
    </ul>
  </div>
</Phase>

    </div>
  )
}

/* ═══════════════════════════════════════════════════════
   SHELL
   ═══════════════════════════════════════════════════════ */

export default function GuideApp() {
  return (
    <GuideProvider>
      <div className="max-w-[1200px] mx-auto px-4 md:px-8 pb-16">

        {/* Disclaimer */}
        <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 mt-6 mb-6 text-sm text-amber-900 leading-relaxed">
          <strong>⚠️ Draft operational guide.</strong> Not endorsed by Microsoft, StarWind, or Veeam.
          The operator must adapt and test all procedures for their specific environment.
          No zero-downtime guarantee. <strong>Commands are never executed by this page</strong> — it is a reference only.
          <strong> Test in a lab first.</strong>
        </div>

        {/* Title */}
        <div className="mb-8">
          <h1 className="text-2xl md:text-3xl font-display font-bold tracking-tight text-foreground mb-1">
            Hyper-V Cluster Rolling Upgrade Guide
          </h1>
          <p className="text-muted-foreground">
            Windows Server 2016 → 2019 · Two-Node Cluster · StarWind VSAN · Veeam
          </p>
        </div>

        <SettingsPanel />
        <PhaseNav />
        <Content />

        {/* Verification scope */}
        <div className="mt-4 pt-4 border-t border-border">
          <p className="text-xs text-muted-foreground italic">
            <strong>Verification scope:</strong> Page behaviour (rendering, input validation, hostname substitution,
            copy functionality, persistence, responsive layout) has been tested. The production upgrade procedure itself
            has <strong>NOT</strong> been executed or lab-tested by the author — validate in a lab first.
          </p>
        </div>

      </div>
    </GuideProvider>
  )
}
