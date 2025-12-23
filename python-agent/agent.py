#!/usr/bin/env python3
"""
Sistem Pakar - Hardware Monitoring Agent
Agent ini memonitor kondisi hardware komputer dan mengirim data ke backend.
"""

import os
import sys
import time
import json
import logging
import platform
import threading
from datetime import datetime
from typing import Dict, Any, Optional
from pathlib import Path

import psutil
import requests

# Load config from .env file if exists
def load_config():
    """Load configuration from config.env file."""
    config_file = Path(__file__).parent / 'config.env'
    if config_file.exists():
        with open(config_file, 'r') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    key, value = line.split('=', 1)
                    if value and value != 'paste-your-user-id-here':
                        os.environ.setdefault(key.strip(), value.strip())

load_config()

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(sys.stdout),
        logging.FileHandler('agent.log', encoding='utf-8')
    ]
)
logger = logging.getLogger(__name__)

# Configuration
API_URL = os.getenv('API_URL', 'http://localhost:3001/api/agent')
SCAN_INTERVAL = int(os.getenv('SCAN_INTERVAL', '60'))
AUTH_TOKEN = os.getenv('AUTH_TOKEN', '')
USER_EMAIL = os.getenv('USER_EMAIL', 'user@sistempakar.com')  # Default ke user biasa
USER_ID = os.getenv('USER_ID', '')  # Bisa di-set manual atau diambil otomatis
USER_ID = os.getenv('USER_ID', '')


class SystemMonitor:
    """Monitor untuk mengumpulkan data sistem."""
    
    def __init__(self):
        self.is_windows = platform.system() == 'Windows'
        self.wmi = None
        
        if self.is_windows:
            try:
                import wmi
                self.wmi = wmi.WMI()
            except ImportError:
                logger.warning("WMI module not available, some features disabled")
    
    def get_cpu_info(self) -> Dict[str, Any]:
        """Mendapatkan informasi CPU."""
        cpu_info = {
            'usage': psutil.cpu_percent(interval=1),
            'count': psutil.cpu_count(),
            'freq': None,
            'temp': None
        }
        
        # CPU frequency
        freq = psutil.cpu_freq()
        if freq:
            cpu_info['freq'] = {
                'current': freq.current,
                'min': freq.min,
                'max': freq.max
            }
        
        # CPU temperature (platform specific)
        try:
            if self.is_windows and self.wmi:
                temps = self.wmi.MSAcpi_ThermalZoneTemperature()
                if temps:
                    # Convert from decikelvin to celsius
                    cpu_info['temp'] = (temps[0].CurrentTemperature / 10) - 273.15
            else:
                temps = psutil.sensors_temperatures()
                if temps:
                    for name, entries in temps.items():
                        if 'cpu' in name.lower() or 'core' in name.lower():
                            cpu_info['temp'] = entries[0].current
                            break
        except Exception as e:
            logger.debug(f"Could not get CPU temp: {e}")
        
        return cpu_info
    
    def get_memory_info(self) -> Dict[str, Any]:
        """Mendapatkan informasi RAM."""
        mem = psutil.virtual_memory()
        return {
            'total': mem.total,
            'available': mem.available,
            'used': mem.used,
            'usage': mem.percent,
            'total_gb': round(mem.total / (1024**3), 2),
            'used_gb': round(mem.used / (1024**3), 2)
        }
    
    def get_disk_info(self) -> Dict[str, Any]:
        """Mendapatkan informasi disk/storage."""
        disks = []
        
        for partition in psutil.disk_partitions():
            try:
                usage = psutil.disk_usage(partition.mountpoint)
                disk_info = {
                    'device': partition.device,
                    'mountpoint': partition.mountpoint,
                    'fstype': partition.fstype,
                    'total': usage.total,
                    'used': usage.used,
                    'free': usage.free,
                    'usage': usage.percent,
                    'total_gb': round(usage.total / (1024**3), 2),
                    'free_gb': round(usage.free / (1024**3), 2),
                    'health': 'UNKNOWN'
                }
                
                # Try to get SMART data
                disk_info['health'] = self._get_disk_health(partition.device)
                
                disks.append(disk_info)
            except (PermissionError, OSError) as e:
                logger.debug(f"Could not access {partition.mountpoint}: {e}")
        
        # Get primary disk info
        primary = disks[0] if disks else {}
        
        return {
            'disks': disks,
            'primary_usage': primary.get('usage', 0),
            'primary_total': primary.get('total_gb', 0),
            'primary_free': primary.get('free_gb', 0),
            'primary_health': primary.get('health', 'UNKNOWN')
        }
    
    def _get_disk_health(self, device: str) -> str:
        """Mendapatkan status kesehatan disk dari SMART."""
        try:
            from pySMART import Device
            disk = Device(device)
            if disk.assessment:
                if disk.assessment == 'PASS':
                    return 'GOOD'
                elif disk.assessment == 'FAIL':
                    return 'BAD'
            return 'UNKNOWN'
        except Exception:
            return 'UNKNOWN'
    
    def get_gpu_info(self) -> Optional[Dict[str, Any]]:
        """Mendapatkan informasi GPU."""
        try:
            import GPUtil
            gpus = GPUtil.getGPUs()
            if not gpus:
                return None
            
            gpu = gpus[0]
            return {
                'name': gpu.name,
                'usage': gpu.load * 100,
                'memory_total': gpu.memoryTotal,
                'memory_used': gpu.memoryUsed,
                'memory_usage': (gpu.memoryUsed / gpu.memoryTotal) * 100 if gpu.memoryTotal > 0 else 0,
                'temp': gpu.temperature,
                'driver': gpu.driver
            }
        except ImportError:
            logger.debug("GPUtil not available")
            return None
        except Exception as e:
            logger.debug(f"Could not get GPU info: {e}")
            return None
    
    def get_network_info(self) -> Dict[str, Any]:
        """Mendapatkan informasi jaringan."""
        net_info = {
            'status': 'DISCONNECTED',
            'interfaces': [],
            'io_counters': None
        }
        
        # Check internet connectivity
        try:
            requests.get('https://www.google.com', timeout=5)
            net_info['status'] = 'CONNECTED'
        except Exception:
            net_info['status'] = 'DISCONNECTED'
        
        # Network interfaces
        addrs = psutil.net_if_addrs()
        stats = psutil.net_if_stats()
        
        for iface, addresses in addrs.items():
            if iface in stats and stats[iface].isup:
                for addr in addresses:
                    if addr.family.name == 'AF_INET':
                        net_info['interfaces'].append({
                            'name': iface,
                            'ip': addr.address,
                            'speed': stats[iface].speed
                        })
                        break
        
        # Network I/O
        io = psutil.net_io_counters()
        net_info['io_counters'] = {
            'bytes_sent': io.bytes_sent,
            'bytes_recv': io.bytes_recv,
            'packets_sent': io.packets_sent,
            'packets_recv': io.packets_recv
        }
        
        return net_info
    
    def get_system_info(self) -> Dict[str, Any]:
        """Mendapatkan informasi sistem umum."""
        boot_time = datetime.fromtimestamp(psutil.boot_time())
        
        return {
            'platform': platform.system(),
            'platform_release': platform.release(),
            'platform_version': platform.version(),
            'architecture': platform.machine(),
            'hostname': platform.node(),
            'processor': platform.processor(),
            'boot_time': boot_time.isoformat(),
            'uptime_hours': round((datetime.now() - boot_time).total_seconds() / 3600, 2)
        }
    
    def collect_all(self) -> Dict[str, Any]:
        """Mengumpulkan semua data sistem."""
        logger.info("Collecting system data...")
        
        data = {
            'timestamp': datetime.now().isoformat(),
            'system': self.get_system_info(),
            'cpu': self.get_cpu_info(),
            'memory': self.get_memory_info(),
            'disk': self.get_disk_info(),
            'network': self.get_network_info()
        }
        
        # GPU info (optional)
        gpu_info = self.get_gpu_info()
        if gpu_info:
            data['gpu'] = gpu_info
        
        # Detect potential issues
        data['issues'] = self._detect_issues(data)
        
        logger.info(f"Data collected: CPU {data['cpu']['usage']}%, RAM {data['memory']['usage']}%")
        
        return data
    
    def _detect_issues(self, data: Dict[str, Any]) -> list:
        """Mendeteksi potensi masalah berdasarkan data."""
        issues = []
        
        # CPU issues
        if data['cpu']['usage'] > 90:
            issues.append({
                'type': 'CPU_HIGH',
                'severity': 'CRITICAL',
                'message': f"CPU usage sangat tinggi: {data['cpu']['usage']}%"
            })
        elif data['cpu']['usage'] > 70:
            issues.append({
                'type': 'CPU_WARNING',
                'severity': 'WARNING',
                'message': f"CPU usage tinggi: {data['cpu']['usage']}%"
            })
        
        if data['cpu']['temp'] and data['cpu']['temp'] > 85:
            issues.append({
                'type': 'CPU_TEMP_HIGH',
                'severity': 'CRITICAL',
                'message': f"Suhu CPU sangat tinggi: {data['cpu']['temp']}°C"
            })
        elif data['cpu']['temp'] and data['cpu']['temp'] > 70:
            issues.append({
                'type': 'CPU_TEMP_WARNING',
                'severity': 'WARNING',
                'message': f"Suhu CPU tinggi: {data['cpu']['temp']}°C"
            })
        
        # Memory issues
        if data['memory']['usage'] > 90:
            issues.append({
                'type': 'RAM_HIGH',
                'severity': 'CRITICAL',
                'message': f"RAM usage sangat tinggi: {data['memory']['usage']}%"
            })
        elif data['memory']['usage'] > 80:
            issues.append({
                'type': 'RAM_WARNING',
                'severity': 'WARNING',
                'message': f"RAM usage tinggi: {data['memory']['usage']}%"
            })
        
        # Disk issues
        if data['disk']['primary_usage'] > 95:
            issues.append({
                'type': 'DISK_FULL',
                'severity': 'CRITICAL',
                'message': f"Storage hampir penuh: {data['disk']['primary_usage']}%"
            })
        elif data['disk']['primary_usage'] > 85:
            issues.append({
                'type': 'DISK_WARNING',
                'severity': 'WARNING',
                'message': f"Storage hampir penuh: {data['disk']['primary_usage']}%"
            })
        
        if data['disk']['primary_health'] == 'BAD':
            issues.append({
                'type': 'DISK_HEALTH',
                'severity': 'CRITICAL',
                'message': "Status kesehatan disk BURUK! Backup data segera."
            })
        
        # GPU issues
        if 'gpu' in data:
            if data['gpu']['temp'] and data['gpu']['temp'] > 90:
                issues.append({
                    'type': 'GPU_TEMP_HIGH',
                    'severity': 'CRITICAL',
                    'message': f"Suhu GPU sangat tinggi: {data['gpu']['temp']}°C"
                })
            if data['gpu']['usage'] > 95:
                issues.append({
                    'type': 'GPU_HIGH',
                    'severity': 'WARNING',
                    'message': f"GPU usage sangat tinggi: {data['gpu']['usage']}%"
                })
        
        # Network issues
        if data['network']['status'] == 'DISCONNECTED':
            issues.append({
                'type': 'NETWORK_DOWN',
                'severity': 'WARNING',
                'message': "Tidak ada koneksi internet"
            })
        
        return issues


class AgentClient:
    """Client untuk berkomunikasi dengan backend."""
    
    def __init__(self, api_url: str, auth_token: str = '', user_email: str = '', user_id: str = ''):
        self.api_url = api_url
        self.auth_token = auth_token
        self.user_email = user_email
        self.user_id = user_id
        self.session = requests.Session()
        
        if auth_token:
            self.session.headers['Authorization'] = f'Bearer {auth_token}'
        
        self.session.headers['Content-Type'] = 'application/json'
        
        # Dapatkan user_id jika belum ada
        if not self.user_id and self.user_email:
            self._fetch_user_id()
    
    def _fetch_user_id(self):
        """Mengambil user ID dari backend berdasarkan email."""
        try:
            response = self.session.get(
                f"{self.api_url}/user-id/{self.user_email}",
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get('success') and data.get('data'):
                    self.user_id = data['data']['id']
                    logger.info(f"User ID obtained: {self.user_id} ({self.user_email})")
            else:
                logger.error(f"Failed to get user ID: {response.status_code} - {response.text}")
        except Exception as e:
            logger.error(f"Error fetching user ID: {e}")
    
    def send_data(self, data: Dict[str, Any]) -> bool:
        """Mengirim data ke backend."""
        try:
            # Check if user_id is available
            if not self.user_id:
                logger.warning("User ID not available. Trying to fetch...")
                self._fetch_user_id()
                if not self.user_id:
                    logger.error("Could not get user ID. Make sure backend is running.")
                    return False
            
            # Format data untuk backend
            payload = {
                'userId': self.user_id,
                'cpuTemp': data.get('cpu', {}).get('temp'),
                'cpuUsage': data.get('cpu', {}).get('usage'),
                'gpuTemp': data.get('gpu', {}).get('temp') if data.get('gpu') else None,
                'gpuUsage': data.get('gpu', {}).get('usage') if data.get('gpu') else None,
                'ramUsage': data.get('memory', {}).get('usage'),
                'ramTotal': data.get('memory', {}).get('total'),
                'diskUsage': data.get('disk', {}).get('primary_usage'),
                'diskTotal': data.get('disk', {}).get('primary_total'),
                'diskHealth': data.get('disk', {}).get('primary_health', 'UNKNOWN'),
                'networkStatus': data.get('network', {}).get('status', 'UNKNOWN'),
                'errors': data.get('issues', []),
                'rawData': data  # Include raw data for debugging
            }
            
            response = self.session.post(
                f"{self.api_url}/data",
                json=payload,
                timeout=30
            )
            
            if response.status_code == 200:
                result = response.json()
                logger.info(f"Data sent successfully - Detected: {result.get('data', {}).get('detectedGejalas', 0)} gejalas")
                return True
            else:
                logger.error(f"Failed to send data: {response.status_code} - {response.text}")
                return False
                
        except requests.exceptions.RequestException as e:
            logger.error(f"Network error: {e}")
            return False
    
    def register_agent(self) -> Optional[str]:
        """Mendaftarkan agent ke backend."""
        try:
            system_info = platform.uname()
            response = self.session.post(
                f"{self.api_url}/register",
                json={
                    'hostname': system_info.node,
                    'platform': system_info.system,
                    'version': system_info.version
                },
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                logger.info(f"Agent registered: {data.get('agentId')}")
                return data.get('agentId')
            else:
                logger.error(f"Failed to register: {response.status_code}")
                return None
                
        except Exception as e:
            logger.error(f"Registration error: {e}")
            return None


class MonitoringAgent:
    """Main agent class yang menjalankan monitoring."""
    
    def __init__(self, api_url: str, interval: int = 60, auth_token: str = '', user_email: str = '', user_id: str = ''):
        self.monitor = SystemMonitor()
        self.client = AgentClient(api_url, auth_token, user_email, user_id)
        self.interval = interval
        self.running = False
        self._thread: Optional[threading.Thread] = None
    
    def start(self):
        """Memulai monitoring."""
        if self.running:
            logger.warning("Agent already running")
            return
        
        logger.info(f"Starting monitoring agent (interval: {self.interval}s)")
        self.running = True
        self._thread = threading.Thread(target=self._run_loop, daemon=True)
        self._thread.start()
    
    def stop(self):
        """Menghentikan monitoring."""
        logger.info("Stopping monitoring agent")
        self.running = False
        if self._thread:
            self._thread.join(timeout=5)
    
    def _run_loop(self):
        """Loop utama monitoring."""
        while self.running:
            try:
                data = self.monitor.collect_all()
                self.client.send_data(data)
            except Exception as e:
                logger.error(f"Monitoring error: {e}")
            
            # Sleep with check for stop signal
            for _ in range(self.interval):
                if not self.running:
                    break
                time.sleep(1)
    
    def scan_once(self) -> Dict[str, Any]:
        """Melakukan scan sekali."""
        return self.monitor.collect_all()


def main():
    """Entry point utama."""
    print("""
    ╔═══════════════════════════════════════════════════════════╗
    ║     Sistem Pakar - Hardware Monitoring Agent v1.0         ║
    ║                                                           ║
    ║  Agent ini memonitor kondisi hardware komputer Anda       ║
    ║  dan mengirim data ke sistem pakar untuk diagnosa.        ║
    ╚═══════════════════════════════════════════════════════════╝
    """)
    
    print(f"📡 API URL: {API_URL}")
    print(f"⏱️  Scan Interval: {SCAN_INTERVAL}s")
    print(f"👤 User Email: {USER_EMAIL}")
    if USER_ID:
        print(f"🆔 User ID: {USER_ID[:8]}...")
    else:
        print("🆔 User ID: (akan diambil otomatis dari backend)")
    print("")
    
    # Create and start agent
    agent = MonitoringAgent(
        api_url=API_URL,
        interval=SCAN_INTERVAL,
        auth_token=AUTH_TOKEN,
        user_email=USER_EMAIL,
        user_id=USER_ID
    )
    
    # Check if user_id was obtained
    if agent.client.user_id:
        print(f"✅ Connected as: {USER_EMAIL}")
        print(f"   User ID: {agent.client.user_id}")
    else:
        print("⚠️  WARNING: Could not get User ID from backend!")
        print("   Make sure the Electron app is running (npm run dev)")
        print("")
    
    # Do initial scan
    logger.info("Performing initial system scan...")
    data = agent.scan_once()
    
    print("\n=== System Information ===")
    print(f"Platform: {data['system']['platform']} {data['system']['platform_release']}")
    print(f"Hostname: {data['system']['hostname']}")
    print(f"Uptime: {data['system']['uptime_hours']} hours")
    
    print("\n=== Current Status ===")
    print(f"CPU Usage: {data['cpu']['usage']}%")
    if data['cpu']['temp']:
        print(f"CPU Temperature: {data['cpu']['temp']}°C")
    print(f"RAM Usage: {data['memory']['usage']}% ({data['memory']['used_gb']}/{data['memory']['total_gb']} GB)")
    print(f"Storage Usage: {data['disk']['primary_usage']}% (Free: {data['disk']['primary_free']} GB)")
    print(f"Network: {data['network']['status']}")
    
    if 'gpu' in data:
        print(f"GPU: {data['gpu']['name']} - {data['gpu']['usage']:.1f}% ({data['gpu']['temp']}°C)")
    
    if data['issues']:
        print("\n⚠️  Issues Detected:")
        for issue in data['issues']:
            severity_icon = "🔴" if issue['severity'] == 'CRITICAL' else "🟡"
            print(f"  {severity_icon} {issue['message']}")
    else:
        print("\n✅ No issues detected")
    
    # Start continuous monitoring
    print(f"\nStarting continuous monitoring (interval: {SCAN_INTERVAL}s)")
    print("Press Ctrl+C to stop...\n")
    
    agent.start()
    
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        print("\nStopping agent...")
        agent.stop()
        print("Agent stopped.")


if __name__ == '__main__':
    main()