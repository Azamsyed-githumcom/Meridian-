param(
  [Parameter(Mandatory = $true)]
  [string]$WorkbookPath,
  [string]$ProductsOutput = "public\catalogue\products.json",
  [string]$ReviewOutput = "catalogue\review-parts.json"
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.IO.Compression.FileSystem

function Read-WorkbookXml([System.IO.Compression.ZipArchive]$Archive, [string]$Name) {
  $entry = $Archive.GetEntry($Name)
  if (-not $entry) { throw "Workbook is missing $Name." }
  $reader = [System.IO.StreamReader]::new($entry.Open())
  try {
    $document = [System.Xml.XmlDocument]::new()
    $document.LoadXml($reader.ReadToEnd())
    return $document
  } finally {
    $reader.Dispose()
  }
}

function Get-CellText($Cell, $NamespaceManager, $SharedStrings) {
  $valueNode = $Cell.SelectSingleNode("x:v", $NamespaceManager)
  $value = if ($valueNode) { $valueNode.InnerText } else { "" }
  if ($Cell.GetAttribute("t") -eq "s" -and $value -ne "") {
    return $SharedStrings[[int]$value]
  }
  if ($Cell.GetAttribute("t") -eq "inlineStr") {
    return (($Cell.SelectNodes(".//x:t", $NamespaceManager) | ForEach-Object { $_.InnerText }) -join "")
  }
  return $value
}

function Get-Category([string]$Description) {
  $description = $Description.ToUpperInvariant()
  $context = $description

  if ($context -match "PULLDOWN|PULLBACK|FEED\s+CYL|ROD\s+SUPPORT|DRILL(?:ING)?\b|FEED\s+SYSTEM") {
    return "drilling-feed-system-components"
  }
  if ($context -match "\bBRAKE\b|FRICTION\s+PLATE|BRAKE\s+LINING|BRAKE\s+GROUP") {
    return "brake-components"
  }
  if ($context -match "\bTRACK\b|UNDERCARRIAGE|TRACK\s+ROLLER|TRACK\s+CHAIN|TRACK\s+SHOE|SPROCKET\s+SEGMENT|IDLER\s+(?:SHAFT|GROUP|WHEEL)") {
    return "undercarriage-track-components"
  }
  if ($context -match "\bFUEL\b|INJECTOR|INJECTION\s+PUMP") {
    return "fuel-system-components"
  }
  if ($context -match "\bRADIATOR\b|THERMOSTAT|WATER\s+PUMP|OIL\s+COOLER|COOLING\s+FAN|COOLANT") {
    return "cooling-system-components"
  }
  if ($context -match "\bALTERNATOR\b|\bSTARTER\s+MOTOR\b|\bSOLENOID\b|\bWIRING\s+HARNESS\b|\bELECTRICAL\b|\bSENSOR\b") {
    return "electrical-components"
  }
  if ($context -match "\bENGINE\b|TURBOCHARGER|CRANKSHAFT|CAMSHAFT|ENGINE\s+OVERHAUL") {
    return "engine-components"
  }
  if ($context -match "\bWHEEL\b|\bHUB\b|\bAXLE\b|\bSPINDLE\b|\bWHEEL\s+CONE\b") {
    return "wheels-hubs-axles"
  }
  if ($context -match "\bTIE\s+ROD\b|\bSTEERING\b|\bSTRG\b|\bSWAY\s+BAR\b|\bSUSPENSION\b|\bSUSP\b|HYDROSTRUT") {
    return "suspension-steering"
  }
  if ($context -match "\bTRANSMISSION\b|\bDRIVETRAIN\b|\bFINAL\s+DRIVE\b|\bTORQUE\s+CONVERTER\b|\bINCHING\s+DRIVE\b|\bCLUSTER\s+GEAR\b|\bSHAFT[- ]CLUSTER\s+GEAR\b|\bSPLINE\s+ADAPTER\b") {
    return "transmission-drivetrain"
  }
  if ($context -match "\bSEAL\b|O[- /]?RING|GASKET|WIPER|BACK[- ]?UP\s+RING|DUO\s+CONE\s+SEAL") {
    return "seals-o-rings-gaskets"
  }
  if ($context -match "\bBEARING\b|\bBUSHING\b|\bBUSH\b|\bROLLER\s+BRG\b|\bBRG\s+SLEEVE\b|\bRACE\b") {
    return "bearings-bushings"
  }
  if ($description -match "\bBOLT\b|\bCAPSCREW\b|\bSCREW\b|\bNUT\b|\bWASHER\b|\bLOCKWASHER\b|\bCOTTER\s+PIN\b|\bDRIVE\s+SCREW\b|\bFASTENER\b") {
    return "fasteners-hardware"
  }
  if ($context -match "\bHYDRAULIC\b|\bHYDRO\b|\bACCUMULATOR\b") {
    return "hydraulic-components"
  }
  return $null
}

function Get-Subcategory([string]$Category, [string]$Description) {
  switch ($Category) {
    "hydraulic-components" {
      if ($Description -match "PUMP") { return "Pumps" }
      if ($Description -match "VALVE") { return "Valves" }
      if ($Description -match "CYL|BARREL|PLUNGER|GLAND|PISTON|ROD ASS|HEAD") { return "Cylinder components" }
      if ($Description -match "ACCUMULATOR") { return "Accumulators" }
      return "Hydraulic parts"
    }
    "engine-components" { return "Engine components" }
    "electrical-components" { if ($Description -match "ALTERNATOR") { return "Alternators" }; return "Starting and electrical" }
    "bearings-bushings" { if ($Description -match "BUSH") { return "Bushings" }; return "Bearings and races" }
    "seals-o-rings-gaskets" { if ($Description -match "O[- /]?RING") { return "O-rings and backup rings" }; if ($Description -match "GASKET") { return "Gaskets" }; return "Seals and seal kits" }
    "fasteners-hardware" { if ($Description -match "WASHER") { return "Washers" }; if ($Description -match "NUT") { return "Nuts" }; return "Bolts and hardware" }
    "suspension-steering" { if ($Description -match "STEER|STRG|TIE ROD|SWAY BAR") { return "Steering and linkage" }; return "Suspension components" }
    "transmission-drivetrain" { return "Transmission and drive components" }
    "brake-components" { return "Brake components" }
    "cooling-system-components" { return "Cooling components" }
    "fuel-system-components" { return "Fuel components" }
    "wheels-hubs-axles" { return "Wheels, hubs and axles" }
    "undercarriage-track-components" { return "Track and undercarriage" }
    "drilling-feed-system-components" { return "Drilling and feed components" }
  }
  return $null
}

function Normalize-Description([string]$Value) {
  return ([regex]::Replace($Value.ToUpperInvariant(), "[^A-Z0-9]+", " ")).Trim()
}

function Get-StableId([string]$Value) {
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($Value)
  $algorithm = [System.Security.Cryptography.SHA256]::Create()
  try {
    $hash = $algorithm.ComputeHash($bytes)
  } finally {
    $algorithm.Dispose()
  }
  return ([System.BitConverter]::ToString($hash).Replace("-", "")).Substring(0, 16).ToLowerInvariant()
}

$archive = [System.IO.Compression.ZipFile]::OpenRead((Resolve-Path $WorkbookPath))
try {
  $sharedDocument = Read-WorkbookXml $archive "xl/sharedStrings.xml"
  $sharedManager = [System.Xml.XmlNamespaceManager]::new($sharedDocument.NameTable)
  $sharedManager.AddNamespace("x", "http://schemas.openxmlformats.org/spreadsheetml/2006/main")
  $sharedStrings = @(
    foreach ($item in $sharedDocument.SelectNodes("//x:si", $sharedManager)) {
      ($item.SelectNodes(".//x:t", $sharedManager) | ForEach-Object { $_.InnerText }) -join ""
    }
  )

  $sheet = Read-WorkbookXml $archive "xl/worksheets/sheet1.xml"
  $manager = [System.Xml.XmlNamespaceManager]::new($sheet.NameTable)
  $manager.AddNamespace("x", "http://schemas.openxmlformats.org/spreadsheetml/2006/main")
  $records = [System.Collections.Generic.List[object]]::new()
  foreach ($row in $sheet.SelectNodes("//x:sheetData/x:row", $manager) | Select-Object -Skip 1) {
    $values = @("", "", "", "", "")
    foreach ($cell in $row.SelectNodes("x:c", $manager)) {
      $column = [regex]::Match($cell.GetAttribute("r"), "^[A-Z]+").Value
      $index = 0
      foreach ($letter in $column.ToCharArray()) { $index = $index * 26 + [int][char]$letter - 64 }
      $index--
      if ($index -ge 0 -and $index -lt $values.Length) {
        $values[$index] = (Get-CellText $cell $manager $sharedStrings).Trim()
      }
    }
    if (($values -join "").Trim()) {
      $records.Add([pscustomobject]@{
        partNumber = $values[0]
        description = $values[1]
        type = $values[2]
        manufacturer = $values[3]
        model = $values[4]
        sourceRow = [int]$row.GetAttribute("r")
      })
    }
  }
} finally {
  $archive.Dispose()
}

$groups = @{}
foreach ($record in $records) {
  $key = "$($record.manufacturer.ToUpperInvariant())|$($record.partNumber.ToUpperInvariant())"
  if (-not $groups.ContainsKey($key)) { $groups[$key] = [System.Collections.Generic.List[object]]::new() }
  $groups[$key].Add($record)
}

$products = [System.Collections.Generic.List[object]]::new()
$review = [System.Collections.Generic.List[object]]::new()
foreach ($group in $groups.GetEnumerator()) {
  $items = @($group.Value)
  $descriptions = @($items | ForEach-Object { $_.description } | Where-Object { $_ } | Sort-Object -Unique)
  $normalizedDescriptions = @($descriptions | ForEach-Object { Normalize-Description $_ } | Sort-Object -Unique)
  $classifications = @(
    $items | ForEach-Object { Get-Category $_.description } |
      Where-Object { $_ } | Sort-Object -Unique
  )
  $models = @(
    $items | ForEach-Object { $_.model } |
      Where-Object { $_ -and $_ -notmatch "^\?+$|^(N\/A|NA|UNKNOWN|NONE)$" } |
      Sort-Object -Unique
  )
  $reason = $null
  if (-not $items[0].partNumber) { $reason = "Part number is missing." }
  elseif (-not $descriptions.Count) { $reason = "Product description is missing." }
  elseif ($normalizedDescriptions.Count -gt 1) { $reason = "Duplicate part number has conflicting descriptions." }
  elseif ($classifications.Count -gt 1) { $reason = "Duplicate records imply conflicting categories." }
  elseif ($classifications.Count -eq 0) { $reason = "Description is insufficient for confident classification." }

  if ($reason) {
    $review.Add([pscustomobject]@{
      partNumber = $items[0].partNumber
      manufacturer = $items[0].manufacturer
      records = @($items | ForEach-Object {
        [pscustomobject]@{
          description = if ($_.description) { $_.description } else { $null }
          type = if ($_.type) { $_.type } else { $null }
          model = if ($_.model) { $_.model } else { $null }
          sourceRow = $_.sourceRow
        }
      })
      reviewReason = $reason
    })
    continue
  }

  $manufacturerSlug = [regex]::Replace($items[0].manufacturer.ToLowerInvariant(), "[^a-z0-9]+", "-").Trim("-")
  $partSlug = [regex]::Replace($items[0].partNumber.ToLowerInvariant(), "[^a-z0-9]+", "-").Trim("-")
  $category = $classifications[0]
  $typeValues = @($items | ForEach-Object { $_.type } | Where-Object { $_ } | Sort-Object -Unique)
  $products.Add([pscustomobject]@{
    id = "part-$((Get-StableId $group.Key))"
    slug = "part-$partSlug-$manufacturerSlug-$((Get-StableId $group.Key).Substring(0, 8))"
    partNumber = $items[0].partNumber
    name = $descriptions[0]
    description = $descriptions[0]
    alternateDescriptions = @($descriptions | Select-Object -Skip 1)
    type = if ($typeValues.Count -eq 1) { $typeValues[0] } elseif ($typeValues.Count -gt 1) { $typeValues } else { $null }
    manufacturer = $items[0].manufacturer
    models = $models
    categorySlug = $category
    subcategory = Get-Subcategory $category $descriptions[0].ToUpperInvariant()
    image = $null
    availability = $null
    specifications = @()
    sourceRows = @($items | ForEach-Object { $_.sourceRow })
  })
}

$products.Sort([System.Comparison[object]]{
  param($left, $right)
  $categoryOrder = [string]::CompareOrdinal($left.categorySlug, $right.categorySlug)
  if ($categoryOrder -ne 0) { return $categoryOrder }
  $partOrder = [string]::CompareOrdinal($left.partNumber, $right.partNumber)
  if ($partOrder -ne 0) { return $partOrder }
  return [string]::CompareOrdinal($left.manufacturer, $right.manufacturer)
})

$review.Sort([System.Comparison[object]]{
  param($left, $right)
  $partOrder = [string]::CompareOrdinal($left.partNumber, $right.partNumber)
  if ($partOrder -ne 0) { return $partOrder }
  return [string]::CompareOrdinal($left.manufacturer, $right.manufacturer)
})

$productsPath = [System.IO.Path]::GetFullPath($ProductsOutput)
$reviewPath = [System.IO.Path]::GetFullPath($ReviewOutput)
[System.IO.Directory]::CreateDirectory([System.IO.Path]::GetDirectoryName($productsPath)) | Out-Null
[System.IO.Directory]::CreateDirectory([System.IO.Path]::GetDirectoryName($reviewPath)) | Out-Null
$encoding = [System.Text.UTF8Encoding]::new($false)
[System.IO.File]::WriteAllText($productsPath, (ConvertTo-Json -InputObject @($products) -Depth 8 -Compress), $encoding)
[System.IO.File]::WriteAllText($reviewPath, (ConvertTo-Json -InputObject @($review) -Depth 8 -Compress), $encoding)

$summary = [pscustomobject]@{
  spreadsheetRows = $records.Count
  distinctManufacturerPartPairs = $groups.Count
  publishedProducts = $products.Count
  reviewItems = $review.Count
  categoryCounts = @($products | Group-Object categorySlug | Sort-Object Name | ForEach-Object {
    [pscustomobject]@{ category = $_.Name; count = $_.Count }
  })
  reviewReasons = @($review | Group-Object reviewReason | Sort-Object Name | ForEach-Object {
    [pscustomobject]@{ reason = $_.Name; count = $_.Count }
  })
  outputs = @($productsPath, $reviewPath)
}
$summary | ConvertTo-Json -Depth 5
