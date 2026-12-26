param(
    [string]$ToolsDir = "",
    [string]$Output = ""
)

$ErrorActionPreference = "Stop"
$ProjectDir = $PSScriptRoot
$RepoRoot = (Resolve-Path (Join-Path $ProjectDir "..\..")).Path
if (-not $ToolsDir) { $ToolsDir = Join-Path $RepoRoot ".android-tools" }
if (-not $Output) { $Output = Join-Path $ProjectDir "..\dist\VRadar-android-1.0.0.apk" }

$jdkDir = Get-ChildItem (Join-Path $ToolsDir "jdk17") -Directory -ErrorAction Stop |
    Where-Object { Test-Path (Join-Path $_.FullName "bin\javac.exe") } |
    Select-Object -First 1
$buildToolsDir = Get-ChildItem (Join-Path $ToolsDir "build-tools-r35") -Directory -ErrorAction Stop |
    Where-Object { Test-Path (Join-Path $_.FullName "aapt2.exe") } |
    Select-Object -First 1
$androidJarFile = Get-ChildItem (Join-Path $ToolsDir "platform-35_r02") -Recurse -Filter "android.jar" -ErrorAction Stop |
    Select-Object -First 1

if (-not $jdkDir -or -not $buildToolsDir -or -not $androidJarFile) {
    throw "Android tools not found under $ToolsDir. Run the download/bootstrap step first."
}

$jdk = $jdkDir.FullName
$bt = $buildToolsDir.FullName
$androidJar = $androidJarFile.FullName
$buildDir = Join-Path $ProjectDir "build"
$classesDir = Join-Path $buildDir "classes"
$dexDir = Join-Path $buildDir "dex"

$env:JAVA_HOME = $jdk
$env:Path = "$jdk\bin;$bt;$env:Path"

if (Test-Path $buildDir) { Remove-Item -Recurse -Force $buildDir }
New-Item -ItemType Directory -Force -Path $classesDir, $dexDir | Out-Null

Write-Host "[1/7] aapt2 compile"
& "$bt\aapt2.exe" compile --dir (Join-Path $ProjectDir "res") -o (Join-Path $buildDir "res.zip")
if ($LASTEXITCODE -ne 0) { throw "aapt2 compile failed" }

Write-Host "[2/7] aapt2 link"
& "$bt\aapt2.exe" link -o (Join-Path $buildDir "base.apk") `
    -I $androidJar `
    --manifest (Join-Path $ProjectDir "AndroidManifest.xml") `
    -R (Join-Path $buildDir "res.zip") `
    -A (Join-Path $ProjectDir "assets") `
    --min-sdk-version 24 --target-sdk-version 34 --auto-add-overlay
if ($LASTEXITCODE -ne 0) { throw "aapt2 link failed" }

Write-Host "[3/7] javac"
& "$jdk\bin\javac.exe" -encoding UTF-8 -source 8 -target 8 `
    -bootclasspath $androidJar -classpath $androidJar `
    -d $classesDir (Join-Path $ProjectDir "src\com\vradar\app\MainActivity.java")
if ($LASTEXITCODE -ne 0) { throw "javac failed" }

Write-Host "[4/7] jar + d8"
& "$jdk\bin\jar.exe" --create --file (Join-Path $buildDir "classes.jar") -C $classesDir .
if ($LASTEXITCODE -ne 0) { throw "jar failed" }
& "$bt\d8.bat" --lib $androidJar --min-api 24 --output $dexDir (Join-Path $buildDir "classes.jar")
if ($LASTEXITCODE -ne 0) { throw "d8 failed" }

Write-Host "[5/7] package dex"
Copy-Item -Force (Join-Path $buildDir "base.apk") (Join-Path $buildDir "unsigned.apk")
& "$jdk\bin\jar.exe" --update --file (Join-Path $buildDir "unsigned.apk") -C $dexDir classes.dex
if ($LASTEXITCODE -ne 0) { throw "jar update failed" }
& "$bt\zipalign.exe" -f 4 (Join-Path $buildDir "unsigned.apk") (Join-Path $buildDir "aligned.apk")
if ($LASTEXITCODE -ne 0) { throw "zipalign failed" }

Write-Host "[6/7] sign"
$keystore = Join-Path $ProjectDir "vradar-debug.keystore"
if (-not (Test-Path $keystore)) {
    & "$jdk\bin\keytool.exe" -genkeypair -v -keystore $keystore -alias vradar `
        -keyalg RSA -keysize 2048 -validity 10000 `
        -storepass android -keypass android `
        -dname "CN=VRadar Debug, OU=Personal, O=VRadar, L=Local, ST=Local, C=CN"
    if ($LASTEXITCODE -ne 0) { throw "keytool failed" }
}
$outDir = Split-Path -Parent $Output
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
& "$bt\apksigner.bat" sign --ks $keystore --ks-key-alias vradar `
    --ks-pass pass:android --key-pass pass:android `
    --out $Output (Join-Path $buildDir "aligned.apk")
if ($LASTEXITCODE -ne 0) { throw "apksigner sign failed" }

Write-Host "[7/7] verify"
& "$bt\apksigner.bat" verify --verbose --print-certs $Output
if ($LASTEXITCODE -ne 0) { throw "apksigner verify failed" }
Get-Item $Output | Select-Object FullName, Length
