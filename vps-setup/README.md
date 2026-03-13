# VPS Provisioning Scripts - Dashboard V2

Automated VPS provisioning infrastructure for Dashboard V2 deployment.

## Files

- `config.env` - VPS connection and project configuration
- `ssh_config` - SSH configuration template for VPS access
- `provision_vps.sh` - Main automated VPS setup script
- `test_connection.sh` - SSH connectivity testing utility

## Quick Start

1. **Configure VPS Details**
   ```bash
   # Edit config.env and set your VPS IP
   VPS_IP="YOUR_VPS_IP_HERE"
   ```

2. **Test SSH Connection**
   ```bash
   ./test_connection.sh
   ```

3. **Provision VPS**
   ```bash
   ./provision_vps.sh
   ```

## Prerequisites

- SSH key pair generated (`~/.ssh/id_rsa`)
- SSH key installed on target VPS
- Root SSH access enabled on VPS
- Task 2 completed (setup_scripts/ directory exists)

## Configuration

Edit `config.env` to customize:
- VPS connection details
- Service ports
- Project directories
- SSH settings

## SSH Config Integration

Add to your `~/.ssh/config`:
```bash
cat ssh_config >> ~/.ssh/config
```

Then connect with:
```bash
ssh dashboard-v2
```

## Troubleshooting

If SSH connection fails:
1. Verify VPS IP is correct and accessible
2. Ensure SSH key is installed: `ssh-copy-id root@VPS_IP`
3. Check root SSH access is enabled on VPS
4. Test with: `./test_connection.sh VPS_IP`