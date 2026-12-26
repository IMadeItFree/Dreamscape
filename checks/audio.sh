#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
mkdir -p build/checks
java -m jdk.compiler/com.sun.tools.javac.Main -d build/checks app/src/main/java/com/rebelware/dreamscape/{Mixer,SleepTimer}.java checks/AudioCheck.java
java -cp build/checks com.rebelware.dreamscape.AudioCheck
