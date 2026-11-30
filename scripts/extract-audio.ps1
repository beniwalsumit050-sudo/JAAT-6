Add-Type -AssemblyName System.Runtime.WindowsRuntime
Add-Type -AssemblyName System.IO

[Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime] | Out-Null
[Windows.Storage.StorageFolder, Windows.Storage, ContentType = WindowsRuntime] | Out-Null
[Windows.Media.Transcoding.MediaTranscoder, Windows.Media, ContentType = WindowsRuntime] | Out-Null
[Windows.Media.MediaProperties.MediaEncodingProfile, Windows.Media, ContentType = WindowsRuntime] | Out-Null

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { 
    $_.Name -eq 'AsTask' -and 
    $_.GetParameters().Count -eq 1 -and 
    $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' 
})[0]

$asTaskProgressAction = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { 
    $_.Name -eq 'AsTask' -and 
    $_.GetParameters().Count -eq 1 -and 
    $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncActionWithProgress`1' 
})[0]

function Await-Op($op, $type) {
    $method = $asTaskGeneric.MakeGenericMethod($type)
    $task = $method.Invoke($null, @($op))
    $task.Wait()
    return $task.Result
}

function Await-ProgressAction($action, $progressType) {
    $method = $asTaskProgressAction.MakeGenericMethod($progressType)
    $task = $method.Invoke($null, @($action))
    $task.Wait()
}

$srcPath = (Resolve-Path "music audios\Orochi Genshin.mp4").Path
$dstDir = (Resolve-Path "public\audio").Path
$dstPath = Join-Path $dstDir "Orochi Genshin.m4a"

Write-Host "Source: $srcPath"
Write-Host "Target: $dstPath"

$srcFile = Await-Op ([Windows.Storage.StorageFile]::GetFileFromPathAsync($srcPath)) ([Windows.Storage.StorageFile])
$dstFolder = Await-Op ([Windows.Storage.StorageFolder]::GetFolderFromPathAsync($dstDir)) ([Windows.Storage.StorageFolder])
$dstFile = Await-Op ($dstFolder.CreateFileAsync("Orochi Genshin.m4a", [Windows.Storage.CreationCollisionOption]::ReplaceExisting)) ([Windows.Storage.StorageFile])

$profile = [Windows.Media.MediaProperties.MediaEncodingProfile]::CreateM4a([Windows.Media.MediaProperties.AudioEncodingQuality]::High)
$transcoder = New-Object Windows.Media.Transcoding.MediaTranscoder

$prepareOp = Await-Op ($transcoder.PrepareFileTranscodeAsync($srcFile, $dstFile, $profile)) ([Windows.Media.Transcoding.PrepareTranscodeResult])

if ($prepareOp.CanTranscode) {
    Write-Host "Transcoding in progress..."
    $action = $prepareOp.TranscodeAsync()
    Await-ProgressAction $action ([System.Double])
    $extractedSize = (Get-Item $dstPath).Length
    Write-Host "Extraction COMPLETE! Output: $dstPath ($extractedSize bytes)"
} else {
    Write-Host "Cannot transcode: $($prepareOp.FailureReason)"
}
