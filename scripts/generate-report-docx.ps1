param(
  [string]$InputPath = "docs/INFORME-LABORATORIO.md",
  [string]$OutputPath = "docs/INFORME-LABORATORIO.docx"
)

Add-Type -AssemblyName System.IO.Compression.FileSystem

function Escape-Xml([string]$Text) {
  if ($null -eq $Text) { return "" }
  return [System.Security.SecurityElement]::Escape($Text)
}

function Clean-Inline([string]$Text) {
  $value = $Text.Trim()
  $value = $value -replace "\*\*", ""
  $value = $value -replace "`", ""
  return $value
}

function Paragraph([string]$Text, [string]$Style = $null) {
  $styleXml = ""
  if ($Style) {
    $styleXml = '<w:pPr><w:pStyle w:val="' + $Style + '"/></w:pPr>'
  }
  $safe = Escape-Xml (Clean-Inline $Text)
  return '<w:p>' + $styleXml + '<w:r><w:t xml:space="preserve">' + $safe + '</w:t></w:r></w:p>'
}

function TableXml([object[]]$Rows) {
  $xml = '<w:tbl><w:tblPr><w:tblStyle w:val="TableGrid"/><w:tblW w:w="0" w:type="auto"/><w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="9DB3A8"/><w:left w:val="single" w:sz="4" w:space="0" w:color="9DB3A8"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="9DB3A8"/><w:right w:val="single" w:sz="4" w:space="0" w:color="9DB3A8"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="9DB3A8"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="9DB3A8"/></w:tblBorders></w:tblPr>'
  foreach ($row in $Rows) {
    $xml += '<w:tr>'
    foreach ($cell in $row) {
      $text = Escape-Xml (Clean-Inline $cell)
      $xml += '<w:tc><w:tcPr><w:tcW w:w="2400" w:type="dxa"/></w:tcPr><w:p><w:r><w:t xml:space="preserve">' + $text + '</w:t></w:r></w:p></w:tc>'
    }
    $xml += '</w:tr>'
  }
  $xml += '</w:tbl>'
  return $xml
}

function Parse-Table([string[]]$Lines, [ref]$Index) {
  $rows = @()
  while ($Index.Value -lt $Lines.Count -and $Lines[$Index.Value].Trim().StartsWith("|")) {
    $line = $Lines[$Index.Value].Trim()
    if ($line -notmatch "^\|[\s\-\:\|]+\|$") {
      $cells = $line.Trim("|").Split("|") | ForEach-Object { $_.Trim() }
      $rows += ,$cells
    }
    $Index.Value++
  }
  return TableXml $rows
}

$source = Get-Content -Raw -Encoding UTF8 $InputPath
$lines = $source -split "`r?`n"
$body = ""
$inCode = $false

for ($i = 0; $i -lt $lines.Count; $i++) {
  $line = $lines[$i]
  $trim = $line.Trim()

  if ($trim.StartsWith("```")) {
    $inCode = -not $inCode
    continue
  }

  if ($inCode) {
    if ($trim.Length -gt 0) { $body += Paragraph $line "Code" }
    continue
  }

  if ($trim.Length -eq 0) {
    $body += Paragraph ""
    continue
  }

  if ($trim.StartsWith("|")) {
    $ref = [ref]$i
    $body += Parse-Table $lines $ref
    $i = $ref.Value - 1
    continue
  }

  if ($trim.StartsWith("# ")) {
    $body += Paragraph ($trim.Substring(2)) "Title"
  } elseif ($trim.StartsWith("## ")) {
    $body += Paragraph ($trim.Substring(3)) "Heading1"
  } elseif ($trim.StartsWith("### ")) {
    $body += Paragraph ($trim.Substring(4)) "Heading2"
  } elseif ($trim.StartsWith("- ")) {
    $body += Paragraph ("• " + $trim.Substring(2)) "ListParagraph"
  } elseif ($trim -match "^\d+\. ") {
    $body += Paragraph $trim "ListParagraph"
  } else {
    $body += Paragraph $trim
  }
}

$documentXml = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    $body
    <w:sectPr>
      <w:pgSz w:w="12240" w:h="15840"/>
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>
"@

$stylesXml = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:qFormat/>
    <w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Title">
    <w:name w:val="Title"/>
    <w:basedOn w:val="Normal"/>
    <w:qFormat/>
    <w:rPr><w:b/><w:color w:val="0B3D2E"/><w:sz w:val="40"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1"/>
    <w:basedOn w:val="Normal"/>
    <w:qFormat/>
    <w:pPr><w:spacing w:before="360" w:after="160"/></w:pPr>
    <w:rPr><w:b/><w:color w:val="146B43"/><w:sz w:val="30"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading2">
    <w:name w:val="heading 2"/>
    <w:basedOn w:val="Normal"/>
    <w:qFormat/>
    <w:pPr><w:spacing w:before="240" w:after="120"/></w:pPr>
    <w:rPr><w:b/><w:color w:val="1B4D89"/><w:sz w:val="26"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="ListParagraph">
    <w:name w:val="List Paragraph"/>
    <w:basedOn w:val="Normal"/>
    <w:pPr><w:ind w:left="360"/></w:pPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Code">
    <w:name w:val="Code"/>
    <w:basedOn w:val="Normal"/>
    <w:rPr><w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/><w:color w:val="444444"/><w:sz w:val="20"/></w:rPr>
  </w:style>
  <w:style w:type="table" w:styleId="TableGrid">
    <w:name w:val="Table Grid"/>
    <w:tblPr><w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="9DB3A8"/><w:left w:val="single" w:sz="4" w:space="0" w:color="9DB3A8"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="9DB3A8"/><w:right w:val="single" w:sz="4" w:space="0" w:color="9DB3A8"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="9DB3A8"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="9DB3A8"/></w:tblBorders></w:tblPr>
  </w:style>
</w:styles>
"@

$contentTypes = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>
"@

$rels = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>
"@

$docRels = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"/>
"@

$work = Join-Path (Get-Location) ("docs\.docx-build-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $work | Out-Null
New-Item -ItemType Directory -Path (Join-Path $work "_rels") | Out-Null
New-Item -ItemType Directory -Path (Join-Path $work "word") | Out-Null
New-Item -ItemType Directory -Path (Join-Path $work "word\_rels") | Out-Null

Set-Content -Path (Join-Path $work "[Content_Types].xml") -Value $contentTypes -Encoding UTF8
Set-Content -Path (Join-Path $work "_rels\.rels") -Value $rels -Encoding UTF8
Set-Content -Path (Join-Path $work "word\document.xml") -Value $documentXml -Encoding UTF8
Set-Content -Path (Join-Path $work "word\styles.xml") -Value $stylesXml -Encoding UTF8
Set-Content -Path (Join-Path $work "word\_rels\document.xml.rels") -Value $docRels -Encoding UTF8

$absoluteOutput = Join-Path (Get-Location) $OutputPath
if (Test-Path $absoluteOutput) { [System.IO.File]::Delete($absoluteOutput) }
[System.IO.Compression.ZipFile]::CreateFromDirectory($work, $absoluteOutput)
Remove-Item -LiteralPath $work -Recurse -Force

Write-Host "Documento generado: $absoluteOutput"
