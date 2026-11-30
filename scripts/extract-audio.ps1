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

# Generate MP3
$dstPathMp3 = Join-Path $dstDir "Orochi Genshin.mp3"
$srcFile = Await-Op ([Windows.Storage.StorageFile]::GetFileFromPathAsync($srcPath)) ([Windows.Storage.StorageFile])
$dstFolder = Await-Op ([Windows.Storage.StorageFolder]::GetFolderFromPathAsync($dstDir)) ([Windows.Storage.StorageFolder])
$dstFileMp3 = Await-Op ($dstFolder.CreateFileAsync("Orochi Genshin.mp3", [Windows.Storage.CreationCollisionOption]::ReplaceExisting)) ([Windows.Storage.StorageFile])

$profileMp3 = [Windows.Media.MediaProperties.MediaEncodingProfile]::CreateMp3([Windows.Media.MediaProperties.AudioEncodingQuality]::High)
$transcoder = New-Object Windows.Media.Transcoding.MediaTranscoder

$prepMp3 = Await-Op ($transcoder.PrepareFileTranscodeAsync($srcFile, $dstFileMp3, $profileMp3)) ([Windows.Media.Transcoding.PrepareTranscodeResult])
if ($prepMp3.CanTranscode) {
    Write-Host "Transcoding MP3..."
    Await-ProgressAction ($prepMp3.TranscodeAsync()) ([System.Double])
    $size = (Get-Item $dstPathMp3).Length
    Write-Host "MP3 extracted successfully: $dstPathMp3 ($size bytes)"
}
