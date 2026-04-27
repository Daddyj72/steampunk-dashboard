class MiningControlDeck {
    constructor() {
        this.miners = [
            {
                name: 'Avalon Nano S3',
                id: 'avalon',
                ip: '192.168.1.100',
                port: 4028,
                hashrate: 0.32,
                maxHashrate: 1.3,
                temperature: 58,
                fanSpeed: 4600,
                frequency: 500,
                fanPercent: 80,
                poolStatus: 'connected'
            },
            {
                name: 'Bitaxe 602',
                id: 'bitaxe',
                ip: '192.168.1.101',
                port: 4028,
                hashrate: 0.28,
                maxHashrate: 0.7,
                temperature: 42,
                frequency: 672,
                voltage: 900,
                poolStatus: 'connected'
            }
        ];

        this.totalHashrate = this.miners.reduce((sum, m) => sum + m.hashrate, 0);
        this.rpcConfig = {
            host: '10.21.21.8',
            port: 8332,
            user: 'umbrel',
            pass: 'moneyprintergobrrr'
        };

        this.init();
    }

    init() {
        this.setupEventListeners();
        this.updateDisplay();
        this.startPolling();
    }

    setupEventListeners() {
        document.querySelectorAll('.apply-btn').forEach((btn, idx) => {
            btn.addEventListener('click', () => this.applySettings(idx));
        });

        document.getElementById('avalon-fan-speed').addEventListener('input', (e) => {
            document.getElementById('avalon-fan-percent').textContent = e.target.value + '%';
        });
    }

    updateDisplay() {
        // Update total hashrate
        this.totalHashrate = this.miners.reduce((sum, m) => sum + m.hashrate, 0);
        document.getElementById('totalHashrate').textContent = this.totalHashrate.toFixed(2) + ' GH/S';
        
        // Update gauge
        const maxTotal = this.miners.reduce((sum, m) => sum + m.maxHashrate, 0);
        const percentage = (this.totalHashrate / maxTotal) * 100;
        this.updateGauge('gaugeArc', 'gaugeNeedle', percentage);

        // Update temperature (average)
        const avgTemp = this.miners.reduce((sum, m) => sum + m.temperature, 0) / this.miners.length;
        document.getElementById('tempValue').textContent = avgTemp.toFixed(1) + '°C';
        this.updateGauge('tempArc', 'tempNeedle', (avgTemp / 100) * 100);

        // Update individual miner displays
        this.miners.forEach(miner => {
            document.getElementById(miner.id + '-hashrate').textContent = miner.hashrate.toFixed(2);
            document.getElementById(miner.id + '-temp').textContent = miner.temperature;
            
            if (miner.id === 'avalon') {
                document.getElementById('avalon-fan').textContent = miner.fanSpeed;
            }
            
            const ledElement = document.getElementById(miner.id + '-led');
            ledElement.className = 'status-led ' + miner.poolStatus;
        });
    }

    updateGauge(arcId, needleId, percentage) {
        const arc = document.getElementById(arcId);
        const needle = document.getElementById(needleId);
        
        if (!arc || !needle) return;

        // Calculate arc path (180 degrees)
        const angle = (percentage / 100) * 180;
        const radian = (angle * Math.PI) / 180;
        
        // Update needle rotation
        const cx = arcId === 'gaugeArc' ? 150 : 60;
        const cy = arcId === 'gaugeArc' ? 150 : 130;
        const length = arcId === 'gaugeArc' ? 90 : 70;
        
        const x2 = cx + length * Math.sin(radian);
        const y2 = cy - length * Math.cos(radian);
        
        needle.setAttribute('x2', x2);
        needle.setAttribute('y2', y2);
    }

    applySettings(minerIdx) {
        const miner = this.miners[minerIdx];
        
        if (minerIdx === 0) {
            // Avalon
            const freq = document.getElementById('avalon-freq').value;
            const fan = document.getElementById('avalon-fan-speed').value;
            console.log(`Applying Avalon settings: Freq=${freq}MHz, Fan=${fan}%`);
            miner.frequency = freq;
            miner.fanPercent = fan;
        } else if (minerIdx === 1) {
            // Bitaxe
            const freq = document.getElementById('bitaxe-freq-input').value;
            const volt = document.getElementById('bitaxe-voltage').value;
            console.log(`Applying Bitaxe settings: Freq=${freq}MHz, Voltage=${volt}mV`);
            miner.frequency = freq;
            miner.voltage = volt;
        }
        
        alert(`Settings applied to ${miner.name}`);
    }

    startPolling() {
        setInterval(() => {
            this.simulateData();
            this.updateDisplay();
        }, 1000);
    }

    simulateData() {
        this.miners.forEach(miner => {
            // Simulate slight hashrate variance
            miner.hashrate += (Math.random() - 0.5) * 0.05;
            miner.hashrate = Math.max(0, Math.min(miner.maxHashrate, miner.hashrate));

            // Simulate temperature variance
            miner.temperature += (Math.random() - 0.5) * 2;
            miner.temperature = Math.max(30, Math.min(100, miner.temperature));
        });
    }

    async fetchBitcoinStats() {
        try {
            const auth = btoa(`${this.rpcConfig.user}:${this.rpcConfig.pass}`);
            const response = await fetch(`http://${this.rpcConfig.host}:${this.rpcConfig.port}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Basic ${auth}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    jsonrpc: '1.0',
                    id: 'mining-dashboard',
                    method: 'getblockchaininfo',
                    params: []
                })
            });
            
            if (response.ok) {
                const data = await response.json();
                console.log('Bitcoin Stats:', data.result);
                return data.result;
            }
        } catch (error) {
            console.error('Bitcoin RPC error:', error);
        }
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new MiningControlDeck();
});