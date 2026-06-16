import paramiko, time

ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect('147.93.38.198', port=65002, username='u537593198', password='HKTNJeovah@123', timeout=15)

def run(cmd, timeout=30):
    _, out, err = ssh.exec_command(cmd, timeout=timeout)
    exit_code = out.channel.recv_exit_status()
    o = out.read().decode().strip()
    e = err.read().decode().strip()
    if o: print(o)
    if e: print('[err]', e)
    return o

NODE_BIN = '/opt/alt/alt-nodejs20/root/usr/bin'
NODE     = f'{NODE_BIN}/node'
ENV      = f'PATH={NODE_BIN}:/usr/local/bin:/usr/bin:/bin'
DEST     = '/home/u537593198/domains/esolucoesia.com/public_html/bolao'

print('=== matando processo antigo ===')
run('pkill -f "node dist/server.cjs" 2>/dev/null || true')
time.sleep(1)

# Iniciar com nohup - usar um canal separado que não espera retorno
print('=== iniciando servidor em background ===')
channel = ssh.get_transport().open_session()
channel.exec_command(
    f'cd {DEST} && {ENV} nohup {NODE} dist/server.cjs > /tmp/bolao.log 2>&1 &'
)
time.sleep(5)
channel.close()

print('=== log do servidor ===')
run('cat /tmp/bolao.log')

print('=== processo rodando ===')
run('pgrep -a node | grep server || echo "nao encontrado"')

ssh.close()
